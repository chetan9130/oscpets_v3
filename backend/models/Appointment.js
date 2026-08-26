const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    vetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vet",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    phone: String,
    petName: String,
    petType: String,
    ownerName: String,
    appointmentType: String,
    date: Date,
    time: String,
    intakeForm: {
      reason: String,
    },
    amount: {
      type: Number,
      default: 500,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded", "free"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      default: "online",
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    platformCommission: {
      type: Number,
      default: 0,
    },
    providerAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["scheduled", "in-progress", "completed", "cancelled"],
      default: "scheduled",
    },
    prescription: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
    },
    rescheduled: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
