const mongoose = require("mongoose");

const ReturnItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    reason: {
      type: String,
      required: true,
      default: "OTHER",
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    images: {
      type: [String],
      default: [],
    },
    refundAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const TimelineEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    actorRole: {
      type: String,
      enum: ["customer", "vendor", "admin", "delivery", "system"],
      default: "system",
    },
    actorId: {
      type: String,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const ReturnSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    customer: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      postalCode: { type: String, default: "" },
    },
    items: {
      type: [ReturnItemSchema],
      required: true,
      validate: [
        (items) => items && items.length > 0,
        "Return must include at least one item",
      ],
    },
    totalRefundAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        "RETURN_REQUESTED",
        "RETURN_APPROVED",
        "RETURN_REJECTED",
        "PICKUP_ASSIGNED",
        "PICKED_UP",
        "RETURN_RECEIVED",
        "REFUND_PROCESSING",
        "REFUNDED",
        "REFUND_FAILED",
        "CANCELLED",
      ],
      default: "RETURN_REQUESTED",
      index: true,
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    cancelReason: {
      type: String,
      default: "",
    },
    pickup: {
      status: {
        type: String,
        enum: ["PENDING", "ASSIGNED", "PICKED_UP", "RECEIVED"],
        default: "PENDING",
      },
      deliveryPartner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "DeliveryPartner",
        default: null,
      },
      assignedAt: { type: Date, default: null },
      pickedAt: { type: Date, default: null },
      receivedAt: { type: Date, default: null },
    },
    refund: {
      amount: { type: Number, default: 0 },
      status: {
        type: String,
        enum: ["NONE", "PROCESSING", "COMPLETED", "FAILED"],
        default: "NONE",
      },
      razorpayRefundId: { type: String, default: null },
      paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Payment",
        default: null,
      },
      processedAt: { type: Date, default: null },
      failureReason: { type: String, default: null },
    },
    timeline: {
      type: [TimelineEventSchema],
      default: [],
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    approvedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Compound and lookup indexes
ReturnSchema.index({ userId: 1, createdAt: -1 });
ReturnSchema.index({ vendorId: 1, createdAt: -1 });
ReturnSchema.index({ status: 1, createdAt: -1 });
ReturnSchema.index({ orderId: 1, status: 1 });

module.exports = mongoose.model("Return", ReturnSchema);
