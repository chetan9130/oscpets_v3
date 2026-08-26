const express = require("express");
const router = express.Router();
const paymentService = require("../services/payment/payment.service");
const ledgerService = require("../services/payment/ledger.service");
const settlementService = require("../services/payment/settlement.service");
const Payment = require("../models/Payment");
const authenticate = require("../middleware/authenticate");

/**
 * 1. Create Payment Order
 * Accepts userId, module, referenceId, amount, providerId, providerType
 */
router.post("/payments/create-order", async (req, res) => {
  try {
    const { userId, module, referenceId, referenceType, amount, providerId, providerType, metadata } = req.body;

    const result = await paymentService.createPaymentOrder({
      userId: userId || req.user?._id,
      module,
      referenceId,
      referenceType: referenceType || "Order",
      amount,
      providerId,
      providerType,
      metadata,
    });

    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error("Payment Order Creation Error:", err.message);
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 2. Verify Payment
 * Accepts paymentId / razorpayOrderId, razorpayPaymentId, razorpaySignature
 */
router.post("/payments/verify", async (req, res) => {
  try {
    const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature, paymentMethod } = req.body;

    const result = await paymentService.verifyPayment({
      paymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentMethod,
    });

    res.json(result);
  } catch (err) {
    console.error("Payment Verification Error:", err.message);
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 3. Razorpay Webhook Endpoint
 */
router.post("/payments/webhook", async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"] || req.headers["x-webhook-signature"] || req.body?.mockSignature;
    await paymentService.handleWebhook(req.body, signature);
    res.json({ status: "ok" });
  } catch (err) {
    console.warn("Webhook Handling Note:", err.message);
    res.status(400).json({ error: err.message });
  }
});

/**
 * 4. User Payment History
 */
router.get("/payments/user/:userId", async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({ success: true, payments });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 5. Single Payment Lookup
 */
router.get("/payments/:id", async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id).lean();
    if (!payment) {
      return res.status(404).json({ success: false, error: "Payment not found" });
    }
    res.json({ success: true, payment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 6. Issue Refund
 */
router.post("/payments/:id/refund", async (req, res) => {
  try {
    const { amount, reason } = req.body;
    const result = await paymentService.processRefund({
      paymentId: req.params.id,
      amount,
      reason,
      adminUserId: req.user?._id || "admin",
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 7. Provider Financials & Ledger (for Vendor/Vet/Agent dashboard)
 */
router.get("/providers/:providerType/:providerId/financials", async (req, res) => {
  try {
    const { providerId, providerType } = req.params;
    const financials = await ledgerService.getProviderFinancials(providerId, providerType);
    res.json({ success: true, financials });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
