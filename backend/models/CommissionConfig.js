const mongoose = require("mongoose");

const CommissionConfigSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      enum: [
        "STORE",
        "VET_APPOINTMENT",
        "VIDEO_CONSULTATION",
        "HOME_VISIT",
        "ADOPTION",
        "BREEDING",
        "DELIVERY",
        "OTHER",
      ],
      required: true,
      index: true,
    },
    providerType: {
      type: String,
      enum: ["vendor", "vet", "agent", "delivery_partner", "service_provider"],
      required: true,
      index: true,
    },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 10,
    },
    fixedFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    description: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CommissionConfig", CommissionConfigSchema);
