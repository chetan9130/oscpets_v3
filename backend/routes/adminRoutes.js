const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const Admin = require("../models/Admin");
const Vet = require("../models/Vet");
const Agent = require("../models/Agent");
const Vendor = require("../models/Vendor");
const Order = require("../models/Order");
const Pet = require("../models/Pets");

const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Admin Login
router.post("/adminlogin", authLimiter, validate(schemas.roleLogin.adminLogin), adminController.loginAdmin);

// Legacy admin endpoints
router.post("/api/admin/add-agent", adminController.addAgent);
router.post("/api/admin/add-seller", adminController.addSeller);
router.post("/api/admin/add-delivery-partner", adminController.addDeliveryPartner);

// Admin Stats
router.get("/admin/stats", async (req, res) => {
  try {
    const vetsCount = await Vet.countDocuments();
    const agentsCount = await Agent.countDocuments();
    const vendorsCount = await Vendor.countDocuments();
    const petsCount = await Pet.countDocuments();
    const ordersCount = await Order.countDocuments();
    const allOrders = await Order.find();
    const totalRevenue = allOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.json({
      vetsCount,
      agentsCount,
      vendorsCount,
      petsCount,
      ordersCount,
      totalRevenue
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
