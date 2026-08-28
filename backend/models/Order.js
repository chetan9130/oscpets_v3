const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },

    customer: {
      userId: {
        type: String,
        required: true,
        index: true,
      },
      name: String,
      phone: String,
      address: String,
      city: String,
      postalCode: String,
    },

    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        name: String,
        price: Number,
        qty: {
          type: Number,
          default: 1,
        },
        image: {
          type: String,
          default: "",
        },
        category: {
          type: String,
          default: "Pet Product",
        },
        returnStatus: {
          type: String,
          enum: ["none", "requested", "approved", "rejected", "returned"],
          default: "none",
        },
        returnedQty: {
          type: Number,
          default: 0,
          min: 0,
        },
      },
    ],

    totalAmount: Number,

    paymentMethod: {
      type: String,
      enum: ["cod", "card", "upi", "netbanking", "wallet", "online", "razorpay"],
      default: "cod",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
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
      enum: [
        "pending",
        "confirmed",
        "processing",
        "ready_to_pick",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "returned",
        "return_successful",
      ],
      default: "confirmed",
    },

    trackingNumber: {
      type: String,
      default: () => "OSC" + Math.floor(10000000 + Math.random() * 90000000),
    },

    estimatedDelivery: {
      type: Date,
      default: () => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days default
    },

    cancelReason: {
      type: String,
      default: "",
    },

    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryPartner",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", OrderSchema);
