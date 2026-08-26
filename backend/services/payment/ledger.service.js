const Ledger = require("../../models/Ledger");
const mongoose = require("mongoose");

class LedgerService {
  /**
   * Get the current balance for a provider
   */
  async getCurrentBalance(providerId) {
    if (!providerId) return 0;

    const latestEntry = await Ledger.findOne({ providerId })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    return latestEntry ? Number(latestEntry.balanceAfter) : 0;
  }

  /**
   * Record a credit transaction for a provider
   * @param {Object} params
   */
  async recordCredit({
    providerId,
    providerType,
    amount,
    transactionType,
    referenceType = "Payment",
    referenceId,
    description = "",
  }) {
    const creditAmount = Math.max(0, Number(amount) || 0);
    if (creditAmount === 0 || !providerId) return null;

    const balanceBefore = await this.getCurrentBalance(providerId);
    const balanceAfter = Math.round((balanceBefore + creditAmount) * 100) / 100;

    const ledgerEntry = await Ledger.create({
      providerId,
      providerType,
      transactionType,
      credit: creditAmount,
      debit: 0,
      balanceBefore,
      balanceAfter,
      referenceType,
      referenceId: referenceId.toString(),
      description: description || `Credit for ${transactionType} #${referenceId}`,
    });

    return ledgerEntry;
  }

  /**
   * Record a debit transaction for a provider (Settlement payout, refund reversal, adjustment)
   * @param {Object} params
   */
  async recordDebit({
    providerId,
    providerType,
    amount,
    transactionType,
    referenceType = "Settlement",
    referenceId,
    description = "",
  }) {
    const debitAmount = Math.max(0, Number(amount) || 0);
    if (debitAmount === 0 || !providerId) return null;

    const balanceBefore = await this.getCurrentBalance(providerId);
    const balanceAfter = Math.round((balanceBefore - debitAmount) * 100) / 100;

    const ledgerEntry = await Ledger.create({
      providerId,
      providerType,
      transactionType,
      credit: 0,
      debit: debitAmount,
      balanceBefore,
      balanceAfter,
      referenceType,
      referenceId: referenceId.toString(),
      description: description || `Debit for ${transactionType} #${referenceId}`,
    });

    return ledgerEntry;
  }

  /**
   * Get complete financial overview for a provider
   */
  async getProviderFinancials(providerId, providerType) {
    if (!providerId) {
      return {
        totalEarnings: 0,
        availableBalance: 0,
        totalSettled: 0,
        totalRefunded: 0,
        recentTransactions: [],
      };
    }

    const objectId = mongoose.Types.ObjectId.isValid(providerId)
      ? new mongoose.Types.ObjectId(providerId)
      : providerId;

    const [aggregations, latestEntry, recentTransactions] = await Promise.all([
      Ledger.aggregate([
        { $match: { providerId: objectId } },
        {
          $group: {
            _id: "$transactionType",
            totalCredit: { $sum: "$credit" },
            totalDebit: { $sum: "$debit" },
          },
        },
      ]),
      Ledger.findOne({ providerId: objectId }).sort({ createdAt: -1, _id: -1 }).lean(),
      Ledger.find({ providerId: objectId }).sort({ createdAt: -1, _id: -1 }).limit(25).lean(),
    ]);

    let totalEarnings = 0;
    let totalSettled = 0;
    let totalRefunded = 0;

    aggregations.forEach((item) => {
      if (["SALE", "APPOINTMENT", "CONSULTATION", "DELIVERY"].includes(item._id)) {
        totalEarnings += item.totalCredit;
      }
      if (["SETTLEMENT", "PAYOUT"].includes(item._id)) {
        totalSettled += item.totalDebit;
      }
      if (["REFUND", "REVERSAL"].includes(item._id)) {
        totalRefunded += item.totalDebit;
      }
    });

    const availableBalance = latestEntry ? latestEntry.balanceAfter : 0;

    return {
      providerId,
      providerType,
      totalEarnings: Math.round(totalEarnings * 100) / 100,
      availableBalance: Math.round(availableBalance * 100) / 100,
      totalSettled: Math.round(totalSettled * 100) / 100,
      totalRefunded: Math.round(totalRefunded * 100) / 100,
      recentTransactions,
    };
  }
}

module.exports = new LedgerService();
