const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// User Register
router.post("/register", async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body;

    if (!firstName || !lastName || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        error: "All fields are required",
      });
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        error: "Invalid phone number",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { phone }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: "Email or phone already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      firstName,
      lastName,
      email,
      phone,
      password: hashedPassword,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      userId: user._id,
    });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({
      success: false,
      error: "Internal Server Error",
    });
  }
});

// User Login
router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        error: "Phone and password required",
      });
    }

    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid phone or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: "Invalid phone or password",
      });
    }

    res.json({
      success: true,
      message: "Login successful",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        email: user.email,
        isSeller: user.isSeller || false,
        sellerDetails: user.sellerDetails || {}
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({
      success: false,
      error: "Server error",
    });
  }
});

// Get User Addresses
router.get("/users/:id/addresses", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.addresses || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add User Address
router.post("/users/:id/addresses", async (req, res) => {
  try {
    const { address, label } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.addresses.length >= 3) {
      return res.status(400).json({ error: "Maximum 3 addresses allowed" });
    }

    user.addresses.push({ address, label });
    await user.save();

    res.json(user.addresses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update User Profile
router.put("/users/:id", async (req, res) => {
  try {
    const { firstName, lastName, email, phone } = req.body;
    
    const existing = await User.findOne({
      _id: { $ne: req.params.id },
      $or: [{ email }, { phone }]
    });
    if (existing) {
      return res.status(400).json({ error: "Email or Phone already registered by another account" });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { firstName, lastName, email, phone },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        isSeller: user.isSeller || false,
        sellerDetails: user.sellerDetails || {}
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Become a Seller
router.post("/users/:id/become-seller", async (req, res) => {
  try {
    const { shopName, businessPhone, businessEmail, businessAddress } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        isSeller: true,
        sellerDetails: {
          shopName: shopName || "",
          businessPhone: businessPhone || "",
          businessEmail: businessEmail || "",
          businessAddress: businessAddress || ""
        }
      },
      { new: true }
    );

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      success: true,
      message: "Registered as a seller successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        isSeller: user.isSeller,
        sellerDetails: user.sellerDetails
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register Push Notification Token
router.post("/users/push-token", async (req, res) => {
  try {
    const { userId, pushToken } = req.body;
    if (!userId || !pushToken) {
      return res.status(400).json({ error: "userId and pushToken are required" });
    }

    const user = await User.findByIdAndUpdate(userId, { pushToken }, { new: true });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ success: true, message: "Push token registered successfully" });
  } catch (err) {
    console.error("Push token registration error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
