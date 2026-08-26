const mongoose = require("mongoose");

const ProviderPaymentAccountSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      index: true,
    },
    providerType: {
      type: String,
      enum: ["vendor", "vet", "agent", "delivery_partner", "service_provider"],
      required: true,
      index: true,
    },
    paymentProvider: {
      type: String,
      default: "razorpay",
    },
    paymentAccountId: {
      type: String,
      default: "",
    },
    onboardingStatus: {
      type: String,
      enum: ["NOT_STARTED", "PENDING", "VERIFIED", "REJECTED", "SUSPENDED"],
      default: "VERIFIED", // Test mode default
    },
    kycStatus: {
      type: String,
      enum: ["NOT_SUBMITTED", "PENDING", "VERIFIED", "REJECTED"],
      default: "VERIFIED",
    },
    bankAccountStatus: {
      type: String,
      enum: ["NOT_LINKED", "LINKED", "VERIFIED"],
      default: "VERIFIED",
    },
    isEligibleForSettlement: {
      type: Boolean,
      default: true,
    },
    accountHolderName: {
      type: String,
      default: "",
    },
    bankName: {
      type: String,
      default: "Test Partner Bank",
    },
    accountNumberMasked: {
      type: String,
      default: "•••• 4321",
    },
    ifscCode: {
      type: String,
      default: "OSCP0001234",
    },
    upiId: {
      type: String,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProviderPaymentAccount", ProviderPaymentAccountSchema);
