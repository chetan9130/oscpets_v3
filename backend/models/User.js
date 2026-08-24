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
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
    },

    email: {
      type: String,
      unique: true,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      unique: true,
      required: [true, "Phone number is required"],
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      select: true,
    },

    role: {
      type: String,
      enum: ["user", "vendor", "vet", "delivery", "agent", "admin"],
      default: "user",
    },

    verified: {
      type: Boolean,
      default: false,
    },

    otp: {
      type: String,
      default: null,
    },

    otpExpires: {
      type: Date,
      default: null,
    },

    lastOtpSentAt: {
      type: Date,
      default: null,
    },

    failedLoginAttempts: {
      type: Number,
      default: 0,
    },

    accountLockedUntil: {
      type: Date,
      default: null,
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
    pushToken: {
      type: String,
      default: "",
    },
    notificationPreferences: {
      orderNotifications: { type: Boolean, default: true },
      appointmentNotifications: { type: Boolean, default: true },
      meetingReminders: { type: Boolean, default: true },
      messageNotifications: { type: Boolean, default: true },
      adoptionNotifications: { type: Boolean, default: true },
      breedingNotifications: { type: Boolean, default: true },
      marketingNotifications: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      soundNotifications: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

// Method to check if account is currently locked
UserSchema.methods.isLocked = function () {
  return !!(this.accountLockedUntil && this.accountLockedUntil > Date.now());
};

module.exports = mongoose.model("User", UserSchema);
