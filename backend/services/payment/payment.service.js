const Payment = require("../../models/Payment");
const Order = require("../../models/Order");
const Appointment = require("../../models/Appointment");
const razorpayService = require("./razorpay.service");
const commissionService = require("./commission.service");
const ledgerService = require("./ledger.service");
const settlementService = require("./settlement.service");
const notificationService = require("../notificationService");

class PaymentService {
  /**
   * Create a centralized payment order for any module (Store, Vet Appointment, Service)
   */
  async createPaymentOrder({
    userId,
    module,
    referenceId,
    referenceType = "Order",
    amount,
    providerId = null,
    providerType = "none",
    metadata = {},
  }) {
    if (!userId || !module || !referenceId) {
      throw new Error("Missing required fields for payment creation (userId, module, referenceId)");
    }

    const grossAmount = Math.max(0, Number(amount) || 0);
    if (grossAmount <= 0) {
      throw new Error("Payment amount must be greater than 0");
    }

    // Calculate platform commission and provider earning
    const { platformCommission, providerAmount } = await commissionService.calculate({
      grossAmount,
      module,
      providerType,
    });

    // Create a local Payment record
    const payment = await Payment.create({
      userId,
      module,
      referenceId: referenceId.toString(),
      referenceType,
      grossAmount,
      currency: "INR",
      platformCommission,
      providerAmount,
      providerId,
      providerType,
      status: "CREATED",
      metadata: {
        ...metadata,
      },
    });

    // Create Razorpay Order
    const rzpOrder = await razorpayService.createOrder({
      amountInRupees: grossAmount,
      receipt: `RCP-${payment._id.toString().slice(-8)}`,
      notes: {
        paymentId: payment._id.toString(),
        referenceId: referenceId.toString(),
        module,
      },
    });

    payment.razorpayOrderId = rzpOrder.id;
    payment.status = "PENDING";
    await payment.save();

    return {
      paymentId: payment._id,
      razorpayOrderId: rzpOrder.id,
      amount: grossAmount,
      currency: "INR",
      keyId: razorpayService.getPublicKey(),
      platformCommission,
      providerAmount,
    };
  }

  /**
   * Verify Razorpay Payment Signature and process post-payment lifecycle
   */
  async verifyPayment({
    paymentId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    paymentMethod = "razorpay",
  }) {
    let payment;
    if (paymentId) {
      payment = await Payment.findById(paymentId);
    } else if (razorpayOrderId) {
      payment = await Payment.findOne({ razorpayOrderId });
    }

    if (!payment) {
      throw new Error("Payment record not found");
    }

    // Idempotency: if already PAID, return clean success
    if (payment.status === "PAID") {
      return {
        success: true,
        alreadyProcessed: true,
        payment,
      };
    }

    // Verify signature
    const isValidSignature = razorpayService.verifyPaymentSignature({
      razorpayOrderId: razorpayOrderId || payment.razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValidSignature) {
      payment.status = "FAILED";
      payment.razorpayPaymentId = razorpayPaymentId;
      await payment.save();
      throw new Error("Invalid Razorpay payment signature");
    }

    // Update payment record to PAID
    payment.status = "PAID";
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.paymentMethod = paymentMethod;
    await payment.save();

    // Process module-specific updates
    await this.processSuccessfulPayment(payment);

    return {
      success: true,
      message: "Payment verified successfully",
      payment,
    };
  }

  /**
   * Process post-payment business logic: update Order/Appointment, credit ledger, create pending settlement
   */
  async processSuccessfulPayment(payment) {
    const { module, referenceId, providerId, providerType, providerAmount, grossAmount, userId } = payment;

    // 1. Module-Specific Document Updates
    if (module === "STORE") {
      await Order.findByIdAndUpdate(referenceId, {
        paymentStatus: "paid",
        paymentId: payment._id,
        paymentMethod: payment.paymentMethod || "online",
        platformCommission: payment.platformCommission,
        providerAmount: payment.providerAmount,
      });
    } else if (module === "VET_APPOINTMENT" || module === "VIDEO_CONSULTATION" || module === "HOME_VISIT") {
      await Appointment.findByIdAndUpdate(referenceId, {
        paymentStatus: "paid",
        paymentId: payment._id,
        paymentMethod: payment.paymentMethod || "online",
        platformCommission: payment.platformCommission,
        providerAmount: payment.providerAmount,
      });
    }

    // 2. Record Provider Ledger Credit Entry
    if (providerId && providerType !== "none" && providerAmount > 0) {
      let transactionType = "SALE";
      if (module === "VET_APPOINTMENT" || module === "HOME_VISIT") transactionType = "APPOINTMENT";
      if (module === "VIDEO_CONSULTATION") transactionType = "CONSULTATION";
      if (module === "DELIVERY") transactionType = "DELIVERY";

      await ledgerService.recordCredit({
        providerId,
        providerType,
        amount: providerAmount,
        transactionType,
        referenceType: payment.referenceType || "Payment",
        referenceId: payment.referenceId,
        description: `Earning from ${module} #${referenceId} (Gross: ₹${grossAmount}, Commission: ₹${payment.platformCommission})`,
      });

      // 3. Create Pending Settlement Record
      await settlementService.createPendingSettlement({
        providerId,
        providerType,
        amount: providerAmount,
        referenceId: payment.referenceId,
        metadata: {
          paymentId: payment._id,
          module,
          grossAmount,
        },
      });
    }

    // 4. Send Notifications safely
    try {
      if (userId) {
        await notificationService.sendToUser({
          userId,
          type: "PAYMENT_SUCCESS",
          category: "payment",
          title: "💳 Payment Successful",
          message: `Your payment of ₹${grossAmount} for ${module} was successful. (Ref #${referenceId})`,
          referenceId: payment._id,
          referenceType: "Payment",
          metadata: { paymentId: payment._id, grossAmount, module },
          channels: ["in-app", "socket", "push"],
        });
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal payment notification error:", notifErr.message);
    }
  }

  /**
   * Process a refund for a payment
   */
  async processRefund({ paymentId, amount, reason = "Customer refund", adminUserId = null }) {
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      throw new Error("Payment record not found");
    }

    if (payment.status !== "PAID") {
      throw new Error(`Cannot refund payment with status: ${payment.status}`);
    }

    const refundAmount = amount ? Math.min(payment.grossAmount, Number(amount)) : payment.grossAmount;

    // Call Razorpay Refund
    const rzpRefund = await razorpayService.createRefund({
      razorpayPaymentId: payment.razorpayPaymentId || "pay_sim_mock",
      amountInRupees: refundAmount,
      notes: { reason, adminUserId },
    });

    const isFullRefund = refundAmount >= payment.grossAmount;
    payment.status = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";
    payment.refundStatus = isFullRefund ? "FULL" : "PARTIAL";
    payment.refundAmount = (payment.refundAmount || 0) + refundAmount;
    await payment.save();

    // Reverse provider earnings in Ledger if provider was credited
    if (payment.providerId && payment.providerAmount > 0) {
      const providerReversalRatio = refundAmount / payment.grossAmount;
      const providerDebit = Math.round(payment.providerAmount * providerReversalRatio * 100) / 100;

      await ledgerService.recordDebit({
        providerId: payment.providerId,
        providerType: payment.providerType,
        amount: providerDebit,
        transactionType: "REFUND",
        referenceType: "Payment",
        referenceId: payment._id,
        description: `Refund reversal for payment #${payment._id} (${reason})`,
      });
    }

    // Update target reference document
    if (payment.module === "STORE") {
      await Order.findByIdAndUpdate(payment.referenceId, {
        paymentStatus: isFullRefund ? "refunded" : "partially_refunded",
        status: isFullRefund ? "cancelled" : undefined,
      });
    } else if (payment.module.includes("VET") || payment.module.includes("CONSULTATION")) {
      await Appointment.findByIdAndUpdate(payment.referenceId, {
        paymentStatus: isFullRefund ? "refunded" : "partially_refunded",
        status: isFullRefund ? "cancelled" : undefined,
      });
    }

    return {
      success: true,
      message: "Refund processed successfully",
      refund: rzpRefund,
      payment,
    };
  }

  /**
   * Idempotent Razorpay Webhook processor
   */
  async handleWebhook(rawBody, signatureHeader) {
    const isValid = razorpayService.verifyWebhookSignature(rawBody, signatureHeader);
    if (!isValid) {
      throw new Error("Invalid webhook signature");
    }

    const payload = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
    const event = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;

    console.log(`🔔 Received Razorpay Webhook: ${event}`);

    switch (event) {
      case "payment.captured":
      case "order.paid": {
        const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
        const razorpayPaymentId = paymentEntity?.id;
        if (razorpayOrderId) {
          const payment = await Payment.findOne({ razorpayOrderId });
          if (payment && payment.status !== "PAID") {
            payment.status = "PAID";
            payment.razorpayPaymentId = razorpayPaymentId || payment.razorpayPaymentId;
            await payment.save();
            await this.processSuccessfulPayment(payment);
          }
        }
        break;
      }

      case "payment.failed": {
        const razorpayOrderId = paymentEntity?.order_id;
        if (razorpayOrderId) {
          await Payment.findOneAndUpdate(
            { razorpayOrderId, status: { $ne: "PAID" } },
            { status: "FAILED", razorpayPaymentId: paymentEntity?.id }
          );
        }
        break;
      }

      case "refund.processed": {
        const refundEntity = payload.payload?.refund?.entity;
        const razorpayPaymentId = refundEntity?.payment_id;
        if (razorpayPaymentId) {
          const payment = await Payment.findOne({ razorpayPaymentId });
          if (payment && payment.status === "PAID") {
            payment.status = "REFUNDED";
            payment.refundStatus = "FULL";
            await payment.save();
          }
        }
        break;
      }

      default:
        console.log(`ℹ️ Webhook event '${event}' acknowledged without explicit action.`);
    }

    return { received: true };
  }
}

module.exports = new PaymentService();
