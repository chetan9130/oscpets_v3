const mongoose = require("mongoose");

const LedgerSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    providerType: {
      type: String,
      enum: ["vendor", "vet", "agent", "delivery_partner", "service_provider"],
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      enum: [
        "SALE",
        "APPOINTMENT",
        "CONSULTATION",
        "DELIVERY",
        "COMMISSION",
        "REFUND",
        "ADJUSTMENT",
        "SETTLEMENT",
        "PAYOUT",
        "REVERSAL",
      ],
      required: true,
      index: true,
    },
    credit: {
      type: Number,
      default: 0,
      min: 0,
    },
    debit: {
      type: Number,
      default: 0,
      min: 0,
    },
    balanceBefore: {
      type: Number,
      required: true,
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
    referenceType: {
      type: String,
      required: true,
      default: "Payment",
    },
    referenceId: {
      type: String,
      required: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable ledger records
  }
);

module.exports = mongoose.model("Ledger", LedgerSchema);
