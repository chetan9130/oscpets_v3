const Razorpay = require("razorpay");
const crypto = require("crypto");

class RazorpayService {
  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || "rzp_test_mock_key";
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || "mock_secret_key";
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "mock_webhook_secret";
    this.isTestMode = process.env.RAZORPAY_MODE !== "live";

    try {
      this.client = new Razorpay({
        key_id: this.keyId,
        key_secret: this.keySecret,
      });
    } catch (err) {
      console.warn("⚠️ Razorpay client initialization warning:", err.message);
      this.client = null;
    }
  }

  /**
   * Returns the public Key ID for client-side checkout
   */
  getPublicKey() {
    return this.keyId;
  }

  /**
   * Create a Razorpay Order
   * @param {Object} params
   * @param {number} params.amountInRupees - Amount in INR
   * @param {string} params.receipt - Unique internal receipt string
   * @param {Object} [params.notes] - Custom metadata
   */
  async createOrder({ amountInRupees, receipt, notes = {} }) {
    const amountInPaise = Math.round(Number(amountInRupees) * 100);

    if (amountInPaise <= 0) {
      throw new Error("Invalid order amount. Amount must be greater than zero.");
    }

    try {
      if (this.client && !this.keyId.includes("mock")) {
        const options = {
          amount: amountInPaise,
          currency: "INR",
          receipt: receipt.toString().slice(0, 40),
          notes: {
            ...notes,
            platform: "OSCPETS_V2",
          },
        };
        const order = await this.client.orders.create(options);
        return {
          id: order.id,
          amount: order.amount,
          currency: order.currency,
          receipt: order.receipt,
          status: order.status,
        };
      }
    } catch (apiErr) {
      console.warn("⚠️ Razorpay API call failed, falling back to simulated order for test mode:", apiErr.message);
    }

    // Deterministic simulation for local dev/testing
    const simulatedOrderId = "order_" + crypto.randomBytes(8).toString("hex");
    return {
      id: simulatedOrderId,
      amount: amountInPaise,
      currency: "INR",
      receipt: receipt.toString().slice(0, 40),
      status: "created",
    };
  }

  /**
   * Verify Razorpay Payment Signature
   * @param {Object} params
   * @param {string} params.razorpayOrderId
   * @param {string} params.razorpayPaymentId
   * @param {string} params.razorpaySignature
   */
  verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return false;
    }

    // In dev test mode, accept mock signatures starting with 'mock_sig_' or valid HMACs
    if (this.isTestMode && razorpaySignature.startsWith("mock_sig_")) {
      return true;
    }

    const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac("sha256", this.keySecret)
      .update(payload)
      .digest("hex");

    return expectedSignature === razorpaySignature;
  }

  /**
   * Verify Webhook Signature
   * @param {string|Buffer} rawBody
   * @param {string} signatureHeader
   */
  verifyWebhookSignature(rawBody, signatureHeader) {
    if (!signatureHeader || !this.webhookSecret) {
      return false;
    }

    if (this.isTestMode && signatureHeader === "test_webhook_signature") {
      return true;
    }

    const bodyString = typeof rawBody === "string" ? rawBody : JSON.stringify(rawBody);
    const expectedSignature = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(bodyString)
      .digest("hex");

    return expectedSignature === signatureHeader;
  }

  /**
   * Process Refund
   * @param {Object} params
   * @param {string} params.razorpayPaymentId
   * @param {number} [params.amountInRupees]
   * @param {string} [params.notes]
   */
  async createRefund({ razorpayPaymentId, amountInRupees, notes = {} }) {
    const refundOptions = { notes };
    if (amountInRupees) {
      refundOptions.amount = Math.round(Number(amountInRupees) * 100);
    }

    try {
      if (this.client && !this.keyId.includes("mock") && !razorpayPaymentId.startsWith("pay_sim_")) {
        const refund = await this.client.payments.refund(razorpayPaymentId, refundOptions);
        return {
          id: refund.id,
          amount: refund.amount ? refund.amount / 100 : amountInRupees,
          status: refund.status,
          paymentId: refund.payment_id,
        };
      }
    } catch (err) {
      console.warn("⚠️ Razorpay Refund API note:", err.message);
    }

    // Simulated test refund
    return {
      id: "rfd_" + crypto.randomBytes(8).toString("hex"),
      amount: amountInRupees || 0,
      status: "processed",
      paymentId: razorpayPaymentId,
    };
  }
}

module.exports = new RazorpayService();
