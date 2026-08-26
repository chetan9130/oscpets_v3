const Settlement = require("../../models/Settlement");
const ledgerService = require("./ledger.service");
const ProviderPaymentAccount = require("../../models/ProviderPaymentAccount");

class SettlementService {
  constructor() {
    this.holdDays = Number(process.env.SETTLEMENT_HOLD_DAYS) || 7;
  }

  /**
   * Calculate eligible settlement date based on hold days
   */
  getEligibleDate(days = this.holdDays) {
    const d = new Date();
    d.setDate(d.getDate() + Number(days));
    return d;
  }

  /**
   * Create a pending settlement record for a provider from completed transaction
   */
  async createPendingSettlement({
    providerId,
    providerType,
    amount,
    referenceId,
    holdDays = this.holdDays,
    metadata = {},
  }) {
    const settleAmount = Math.max(0, Number(amount) || 0);
    if (settleAmount === 0 || !providerId) return null;

    const eligibleAt = this.getEligibleDate(holdDays);

    const settlement = await Settlement.create({
      providerId,
      providerType,
      amount: settleAmount,
      currency: "INR",
      status: "PENDING",
      eligibleAt,
      referenceIds: [referenceId.toString()],
      metadata: {
        ...metadata,
        holdDays,
      },
    });

    return settlement;
  }

  /**
   * Evaluate and mark mature pending settlements as ELIGIBLE
   */
  async updateEligibleSettlements() {
    const now = new Date();
    const result = await Settlement.updateMany(
      {
        status: "PENDING",
        eligibleAt: { $lte: now },
      },
      {
        $set: { status: "ELIGIBLE" },
      }
    );
    return result;
  }

  /**
   * Process a settlement payout (In Test Mode: executes simulation and updates immutable ledger)
   */
  async processSettlement(settlementId, { adminUserId = null, simulate = true } = {}) {
    const settlement = await Settlement.findById(settlementId);
    if (!settlement) {
      throw new Error("Settlement record not found");
    }

    if (settlement.status === "PAID") {
      return { success: true, message: "Settlement already processed", settlement };
    }

    if (settlement.status === "CANCELLED") {
      throw new Error("Cannot process a cancelled settlement");
    }

    // Verify provider account eligibility
    let account = await ProviderPaymentAccount.findOne({ providerId: settlement.providerId });
    if (!account) {
      // Auto-create default test account for smooth development
      account = await ProviderPaymentAccount.create({
        providerId: settlement.providerId,
        providerType: settlement.providerType,
        isEligibleForSettlement: true,
      });
    }

    if (!account.isEligibleForSettlement) {
      settlement.status = "FAILED";
      settlement.failureReason = "Provider payment account not verified or KYC suspended";
      await settlement.save();
      throw new Error(settlement.failureReason);
    }

    // Check provider available balance
    const availableBalance = await ledgerService.getCurrentBalance(settlement.providerId);
    if (availableBalance < settlement.amount) {
      settlement.status = "FAILED";
      settlement.failureReason = `Insufficient balance. Available: ₹${availableBalance}, Required: ₹${settlement.amount}`;
      await settlement.save();
      throw new Error(settlement.failureReason);
    }

    // Transition through PROCESSING -> PAID
    settlement.status = "PAID";
    settlement.processedAt = new Date();
    settlement.paymentProvider = "razorpay_test";
    settlement.metadata = {
      ...settlement.metadata,
      processedByAdmin: adminUserId || "system",
      simulation: simulate,
    };
    await settlement.save();

    // Record immutable DEBIT entry in Provider's Ledger
    await ledgerService.recordDebit({
      providerId: settlement.providerId,
      providerType: settlement.providerType,
      amount: settlement.amount,
      transactionType: "SETTLEMENT",
      referenceType: "Settlement",
      referenceId: settlement._id,
      description: `Settlement payout #${settlement.providerSettlementId} (${simulate ? "Test Simulation" : "Payout"})`,
    });

    return {
      success: true,
      message: "Settlement processed successfully",
      settlement,
    };
  }

  /**
   * List settlements with filters for admin dashboard
   */
  async getSettlementsList({ status, providerType, limit = 50, page = 1 } = {}) {
    // Refresh eligible status before returning
    await this.updateEligibleSettlements();

    const query = {};
    if (status) query.status = status;
    if (providerType) query.providerType = providerType;

    const skip = (page - 1) * limit;

    const [settlements, total] = await Promise.all([
      Settlement.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Settlement.countDocuments(query),
    ]);

    return {
      settlements,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }
}

module.exports = new SettlementService();
