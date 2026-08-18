const express = require("express");
const router = express.Router();
const Vendor = require("../models/Vendor");
const Product = require("../models/Product");
const Order = require("../models/Order");
const upload = require("../middleware/upload");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// List vendors
router.get("/vendors", async (req, res) => {
  try {
    const { page = 1, limit = 100, search = "" } = req.query;

    const query = {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { shopName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ],
    };

    const vendors = await Vendor.find(query)
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json(vendors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create vendor (with file uploads)
router.post("/vendors", upload.fields([
  { name: "idProof", maxCount: 1 },
  { name: "license", maxCount: 1 },
  { name: "photo", maxCount: 1 },
  { name: "shopDocs", maxCount: 1 },
]), async (req, res) => {
  try {
    const { name, shopName, email, mobile, shopSince, submitBy, agentId } = req.body;

    if (!name || !email || !mobile) {
      return res.status(400).json({ error: "Missing required fields (name, email, mobile)" });
    }

    const vendorData = {
      name,
      shopName: shopName || "",
      email,
      mobile,
      shopSince: shopSince ? new Date(shopSince) : new Date(),
      submitBy: submitBy || "admin",
      agentId: agentId || null,
      idProof: req.files?.idProof?.[0] ? upload.getBase64(req.files.idProof[0]) : "",
      license: req.files?.license?.[0] ? upload.getBase64(req.files.license[0]) : "",
      shopDocs: req.files?.shopDocs?.[0] ? upload.getBase64(req.files.shopDocs[0]) : "",
      photo: req.files?.photo?.[0] ? upload.getBase64(req.files.photo[0]) : "",
    };

    const vendor = new Vendor(vendorData);
    await vendor.save();

    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vendor:created", data: vendor });
    }
    res.status(201).json(vendor);
  } catch (err) {
    console.error("Vendor POST error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ error: "Duplicate email or phone number" });
    }
    res.status(500).json({ error: err.message });
  }
});

// Update vendor
router.put("/vendors/:id", upload.fields([
  { name: "idProof", maxCount: 1 },
  { name: "license", maxCount: 1 },
  { name: "shopDocs", maxCount: 1 },
  { name: "photo", maxCount: 1 }
]), async (req, res) => {
  try {
    const updateData = {
      name: req.body.name,
      email: req.body.email,
      shopName: req.body.shopName,
      mobile: req.body.mobile,
      status: req.body.status,
      shopSince: req.body.shopSince ? new Date(req.body.shopSince) : undefined
    };

    // remove undefined keys
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    if (req.files?.idProof?.[0]) updateData.idProof = upload.getBase64(req.files.idProof[0]);
    if (req.files?.license?.[0]) updateData.license = upload.getBase64(req.files.license[0]);
    if (req.files?.shopDocs?.[0]) updateData.shopDocs = upload.getBase64(req.files.shopDocs[0]);
    if (req.files?.photo?.[0]) updateData.photo = upload.getBase64(req.files.photo[0]);

    const vendor = await Vendor.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vendor:updated", data: vendor });
    }
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete vendor
router.delete("/vendors/:id", async (req, res) => {
  try {
    await Vendor.findByIdAndDelete(req.params.id);
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vendor:deleted", data: { _id: req.params.id } });
    }
    res.json({ message: "Vendor deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vendor login (mobile)
router.post("/vendors/login", authLimiter, validate(schemas.roleLogin.vendorLogin), async (req, res) => {
  try {
    const { mobile } = req.body;
    if (!mobile) return res.status(400).json({ error: "Mobile number is required" });

    const vendor = await Vendor.findOne({ mobile });
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });
    if (vendor.status !== "active") return res.status(403).json({ error: "Account inactive. Contact admin." });

    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vendor login (alternative route used in frontend)
router.post("/vendor-login", authLimiter, validate(schemas.roleLogin.vendorLogin), async (req, res) => {
  try {
    const { phone } = req.body;
    const vendor = await Vendor.findOne({ mobile: phone });
    if (!vendor) return res.json({ success: false, message: "Vendor not found" });

    res.json({
      success: true,
      vendor: {
        _id: vendor._id,
        name: vendor.name,
        phone: vendor.mobile,
        email: vendor.email,
        status: vendor.status
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Vendor dashboard stats
router.get("/vendor-dashboard/:vendorId", async (req, res) => {
  try {
    const { vendorId } = req.params;
    const totalProducts = await Product.countDocuments({ vendorId });
    const totalOrders = await Order.countDocuments({ vendorId });
    const customers = await Order.distinct("customer.phone", { vendorId });
    const orders = await Order.find({ vendorId });
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.json({
      totalProducts,
      totalOrders,
      totalCustomers: customers.length,
      totalRevenue,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Alias for dashboard stats
router.get("/vendor/dashboard-stats/:vendorId", async (req, res) => {
  try {
    const { vendorId } = req.params;
    const totalProducts = await Product.countDocuments({ vendorId });
    const totalOrders = await Order.countDocuments({ vendorId });
    const customers = await Order.distinct("customer.phone", { vendorId });
    const orders = await Order.find({ vendorId });
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.json({
      totalProducts,
      totalOrders,
      totalCustomers: customers.length,
      totalRevenue,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
