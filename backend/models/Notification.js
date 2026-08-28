const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recipient is required"],
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ["user", "vet", "vendor", "delivery", "agent", "admin"],
      default: "user",
    },
    type: {
      type: String,
      required: [true, "Notification type is required"],
      enum: [
        // Order events
        "ORDER_PLACED",
        "ORDER_CONFIRMED",
        "ORDER_PROCESSING",
        "ORDER_READY_TO_PICK",
        "ORDER_SHIPPED",
        "ORDER_OUT_FOR_DELIVERY",
        "ORDER_DELIVERED",
        "ORDER_CANCELLED",

        // Appointment events
        "APPOINTMENT_BOOKED",
        "APPOINTMENT_CONFIRMED",
        "APPOINTMENT_CANCELLED",
        "APPOINTMENT_RESCHEDULED",

        // Meeting events
        "MEETING_REMINDER",
        "MEETING_STARTED",
        "MEETING_ENDED",
        "VET_JOINED_MEETING",
        "PATIENT_JOINED_MEETING",

        // Prescription events
        "PRESCRIPTION_READY",

        // Adoption & Breeding
        "ADOPTION_REQUEST",
        "ADOPTION_ACCEPTED",
        "ADOPTION_REJECTED",
        "BREEDING_REQUEST",
        "BREEDING_ACCEPTED",
        "BREEDING_REJECTED",

        // Chat & Communication
        "NEW_MESSAGE",

        // Delivery events
        "DELIVERY_ASSIGNED",
        "DELIVERY_PICKED_UP",

        // Return & Refund events
        "RETURN_REQUESTED",
        "RETURN_APPROVED",
        "RETURN_REJECTED",
        "RETURN_PICKUP_ASSIGNED",
        "RETURN_PICKED_UP",
        "RETURN_RECEIVED",
        "REFUND_PROCESSING",
        "REFUND_SUCCESS",
        "REFUND_FAILED",
        "REFUND_INITIATED",
        "REFUND_COMPLETED",

        // Payment events
        "PAYMENT_SUCCESS",
        "PAYMENT_FAILED",

        // Vendor & System
        "VENDOR_STOCK_LOW",
        "SYSTEM_ALERT",
      ],
      index: true,
    },
    category: {
      type: String,
      required: [true, "Notification category is required"],
      enum: [
        "order",
        "appointment",
        "meeting",
        "consultation",
        "message",
        "adoption",
        "breeding",
        "prescription",
        "delivery",
        "payment",
        "return",
        "system",
        "vendor",
      ],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    referenceType: {
      type: String,
      enum: ["Order", "Return", "Appointment", "Payment", "Settlement", "Delivery", "Pet", "Product", "User", "Message", "Consultation", "Prescription", "None", null],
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
      default: ["in-app", "socket", "push", "email"],
    },
    emailStatus: {
      type: String,
      enum: ["PENDING", "SENT", "FAILED", "SKIPPED"],
      default: "PENDING",
      index: true,
    },
    emailError: {
      type: String,
      default: null,
    },
    deliveryStatus: {
      push: { type: String, enum: ["PENDING", "SENT", "FAILED", "SKIPPED"], default: "PENDING" },
      web: { type: String, enum: ["PENDING", "SENT", "FAILED", "SKIPPED"], default: "PENDING" },
      email: { type: String, enum: ["PENDING", "SENT", "FAILED", "SKIPPED"], default: "PENDING" },
      socket: { type: String, enum: ["PENDING", "SENT", "FAILED", "SKIPPED"], default: "PENDING" },
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
    },
  },
  {
    timestamps: true,
  }
);

// Compound and field indexes
NotificationSchema.index({ recipient: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, category: 1, createdAt: -1 });
NotificationSchema.index({ type: 1, referenceId: 1, recipient: 1 });
NotificationSchema.index({ scheduledFor: 1 });

module.exports = mongoose.model("Notification", NotificationSchema);
