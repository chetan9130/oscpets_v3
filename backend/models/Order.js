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
        required: true, // 🔑 IMPORTANT
        index: true,
      },
      name: String,
      phone: String,
      address: String,
    },

    items: [
      {
        productId: mongoose.Schema.Types.ObjectId,
        name: String,
        price: Number,
        qty: Number,
      },
    ],

    totalAmount: Number,

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "ready_to_pick",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending",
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
