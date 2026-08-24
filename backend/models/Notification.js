const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ["user", "vet", "vendor", "delivery", "agent", "admin"],
      default: "user",
    },
    type: {
      type: String,
      required: true,
      enum: [
        // Appointment events
        "APPOINTMENT_BOOKED",
        "APPOINTMENT_CONFIRMED",
        "APPOINTMENT_CANCELLED",
        "APPOINTMENT_RESCHEDULED",
        "MEETING_REMINDER",
        "MEETING_STARTED",
        "MEETING_ENDED",
        "VET_JOINED_MEETING",
        "PATIENT_JOINED_MEETING",

        // Order events
        "ORDER_PLACED",
        "ORDER_CONFIRMED",
        "ORDER_PROCESSING",
        "ORDER_READY_TO_PICK",
        "ORDER_SHIPPED",
        "ORDER_OUT_FOR_DELIVERY",
        "ORDER_DELIVERED",
        "ORDER_CANCELLED",

        // Payment events
        "PAYMENT_SUCCESS",
        "PAYMENT_FAILED",

        // Adoption & Breeding
        "ADOPTION_REQUEST",
        "ADOPTION_ACCEPTED",
        "ADOPTION_REJECTED",
        "BREEDING_REQUEST",
        "BREEDING_ACCEPTED",
        "BREEDING_REJECTED",

        // Messages & Prescriptions
        "NEW_MESSAGE",
        "PRESCRIPTION_READY",

        // Vendor & System
        "VENDOR_STOCK_LOW",
        "SYSTEM_ALERT",
      ],
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        "order",
        "appointment",
        "consultation",
        "adoption",
        "breeding",
        "message",
        "prescription",
        "payment",
        "system",
        "vendor",
      ],
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    referenceType: {
      type: String,
      enum: ["Order", "Appointment", "Pet", "Product", "User", "Message", null],
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "normal", "high", "urgent"],
      default: "normal",
    },
    channels: {
      type: [String],
      enum: ["in-app", "socket", "push", "email"],
      default: ["in-app", "socket"],
    },
    scheduledFor: {
      type: Date,
      default: null,
      index: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // Default 60-day retention
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for optimal querying and pagination
NotificationSchema.index({ recipient: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, category: 1, createdAt: -1 });
NotificationSchema.index({ type: 1, referenceId: 1, recipient: 1 });

module.exports = mongoose.model("Notification", NotificationSchema);
