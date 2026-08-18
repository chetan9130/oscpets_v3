const express = require("express");
const router = express.Router();
const DeliveryPartner = require("../models/DeliveryPartner");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const generateToken = require("../utils/generateToken");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Delivery Partner Login
router.post("/delivery-login", authLimiter, validate(schemas.roleLogin.deliveryLogin), async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;
    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: "Email/Phone and Password are required" });
    }

    const dp = await DeliveryPartner.findOne({
      $or: [{ email: emailOrPhone }, { phone: emailOrPhone }]
    });

    if (!dp) {
      return res.status(404).json({ error: "Delivery Partner not found" });
    }

    if (dp.status !== "active") {
      return res.status(403).json({ error: "Delivery Partner account is inactive" });
    }

    const isMatch = await bcrypt.compare(password, dp.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = generateToken({ _id: dp._id, email: dp.email, role: "delivery" });

    res.json({
      success: true,
      token,
      deliveryPartner: {
        _id: dp._id,
        name: dp.name,
        email: dp.email,
        phone: dp.phone,
        status: dp.status
      }
    });
  } catch (err) {
    console.error("Delivery Partner login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
});

// Get all delivery partners
router.get("/delivery-partners", async (req, res) => {
  try {
    const partners = await DeliveryPartner.find().sort({ createdAt: -1 });
    res.json(partners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a delivery partner (admin)
router.post("/delivery-partners", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const dp = new DeliveryPartner({ name, email, phone: phone || "", password: hash });
    await dp.save();
    res.json(dp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle delivery partner status
router.put("/delivery-partners/:id", async (req, res) => {
  try {
    const dp = await DeliveryPartner.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    res.json(dp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a delivery partner
router.delete("/delivery-partners/:id", async (req, res) => {
  try {
    await DeliveryPartner.findByIdAndDelete(req.params.id);
    res.json({ message: "Delivery Partner deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

