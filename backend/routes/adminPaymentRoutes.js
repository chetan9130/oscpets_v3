const express = require("express");
const router = express.Router();
const Payment = require("../models/Payment");
const Settlement = require("../models/Settlement");
const CommissionConfig = require("../models/CommissionConfig");
const Ledger = require("../models/Ledger");
const settlementService = require("../services/payment/settlement.service");
const commissionService = require("../services/payment/commission.service");

/**
 * 1. Admin Financial Overview (KPIs)
 */
router.get("/admin/financial-overview", async (req, res) => {
  try {
    const [paymentsSummary, settlementsSummary, refundsSummary] = await Promise.all([
      Payment.aggregate([
        { $match: { status: "PAID" } },
        {
          $group: {
            _id: null,
            totalGross: { $sum: "$grossAmount" },
            totalCommission: { $sum: "$platformCommission" },
            totalProviderPayable: { $sum: "$providerAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Settlement.aggregate([
        {
          $group: {
            _id: "$status",
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: { $in: ["REFUNDED", "PARTIALLY_REFUNDED"] } } },
        {
          $group: {
            _id: null,
            totalRefunds: { $sum: "$refundAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const pSummary = paymentsSummary[0] || {
      totalGross: 0,
      totalCommission: 0,
      totalProviderPayable: 0,
      count: 0,
    };

    let totalSettled = 0;
    let pendingSettlement = 0;
    let eligibleSettlement = 0;

    settlementsSummary.forEach((s) => {
      if (s._id === "PAID") totalSettled = s.totalAmount;
      if (s._id === "PENDING") pendingSettlement = s.totalAmount;
      if (s._id === "ELIGIBLE") eligibleSettlement = s.totalAmount;
    });

    const totalRefunds = refundsSummary[0]?.totalRefunds || 0;

    res.json({
      success: true,
      data: {
        totalGrossRevenue: Math.round(pSummary.totalGross * 100) / 100,
        totalPlatformCommission: Math.round(pSummary.totalCommission * 100) / 100,
        totalProviderPayable: Math.round(pSummary.totalProviderPayable * 100) / 100,
        totalSettledAmount: Math.round(totalSettled * 100) / 100,
        pendingSettlementAmount: Math.round((pendingSettlement + eligibleSettlement) * 100) / 100,
        eligibleSettlementAmount: Math.round(eligibleSettlement * 100) / 100,
        totalRefundAmount: Math.round(totalRefunds * 100) / 100,
        paidTransactionsCount: pSummary.count,
      },
    });
  } catch (err) {
    console.error("Admin Financial Overview Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 2. Admin All Payments with filters
 */
router.get("/admin/payments", async (req, res) => {
  try {
    const { module, status, page = 1, limit = 50 } = req.query;
    const query = {};
    if (module) query.module = module;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate("userId", "firstName lastName email phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Payment.countDocuments(query),
    ]);

    res.json({
      success: true,
      payments,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. Admin All Settlements
 */
router.get("/admin/settlements", async (req, res) => {
  try {
    const { status, providerType, page = 1, limit = 50 } = req.query;
    const result = await settlementService.getSettlementsList({
      status,
      providerType,
      page: Number(page),
      limit: Number(limit),
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. Process Settlement
 */
router.post("/admin/settlements/:id/process", async (req, res) => {
  try {
    const result = await settlementService.processSettlement(req.params.id, {
      adminUserId: req.user?._id,
      simulate: true,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 5. Get Commission Configurations
 */
router.get("/admin/commission-configs", async (req, res) => {
  try {
    await commissionService.ensureDefaultConfigs();
    const configs = await CommissionConfig.find().sort({ module: 1 }).lean();
    res.json({ success: true, configs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 6. Update Commission Configuration
 */
router.put("/admin/commission-configs/:id", async (req, res) => {
  try {
    const { percentage, fixedFee, isActive } = req.body;
    const updated = await CommissionConfig.findByIdAndUpdate(
      req.params.id,
      {
        ...(percentage !== undefined ? { percentage: Number(percentage) } : {}),
        ...(fixedFee !== undefined ? { fixedFee: Number(fixedFee) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
      { new: true }
    );
    res.json({ success: true, config: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 7. Admin Provider Ledgers Overview
 */
router.get("/admin/ledger", async (req, res) => {
  try {
    const { providerId, transactionType, limit = 50, page = 1 } = req.query;
    const query = {};
    if (providerId) query.providerId = providerId;
    if (transactionType) query.transactionType = transactionType;

    const skip = (Number(page) - 1) * Number(limit);

    const [entries, total] = await Promise.all([
      Ledger.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Ledger.countDocuments(query),
    ]);

    res.json({
      success: true,
      entries,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
