const mongoose = require("mongoose");

const AddressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home" },
    address: { type: String, required: true },
  },
  { _id: true }
);

const UserSchema = new mongoose.Schema(
  {
    firstName: String,
    lastName: String,

    email: {
      type: String,
      unique: true,
      required: true,
    },

    phone: {
      type: String,
      unique: true,
      required: true,
    },

    password: {
      type: String,
      required: true,
    },

    addresses: {
      type: [AddressSchema],
      validate: [
        (val) => val.length <= 3,
        "Maximum 3 addresses allowed",
      ],
      default: [],
    },
    isSeller: {
      type: Boolean,
      default: false,
    },
    sellerDetails: {
      shopName: { type: String, default: "" },
      businessPhone: { type: String, default: "" },
      businessEmail: { type: String, default: "" },
      businessAddress: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);
