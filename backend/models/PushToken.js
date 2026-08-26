const mongoose = require("mongoose");

const PushTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required for push token"],
      index: true,
    },
    token: {
      type: String,
      required: [true, "Push token string is required"],
      unique: true,
      trim: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ["fcm", "expo", "apns", "web"],
      default: "fcm",
      index: true,
    },
    platform: {
      type: String,
      enum: ["android", "ios", "web", "expo", "unknown"],
      default: "android",
    },
    deviceId: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user query performance
PushTokenSchema.index({ userId: 1, isActive: 1 });
PushTokenSchema.index({ userId: 1, provider: 1, isActive: 1 });

module.exports = mongoose.model("PushToken", PushTokenSchema);
