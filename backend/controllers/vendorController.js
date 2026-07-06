const Vendor = require("../models/Vendor");
const Product = require("../models/Product");
const Order = require("../models/Order");

// GET vendors
exports.getVendors = async (req, res) => {
  try {
    const { page = 1, limit = 6, search = "" } = req.query;

    const query = {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ],
    };

    const vendors = await Vendor.find(query)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json(vendors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// CREATE vendor
exports.createVendor = async (req, res) => {
  try {
    const { name, email, mobile, shopSince } = req.body;

    if (!name || !email || !mobile) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const vendor = await Vendor.create({
      name,
      email,
      mobile,
      shopSince: shopSince ? new Date(shopSince) : new Date(),
      idProof: req.files?.idProof?.[0]?.path || "",
      license: req.files?.license?.[0]?.path || "",
      shopDocs: req.files?.shopDocs?.[0]?.path || "",
      photo: req.files?.photo?.[0]?.path || "",
    });

    res.status(201).json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE vendor
exports.updateVendor = async (req, res) => {
  try {
    const update = { ...req.body };

    if (req.files?.idProof) update.idProof = req.files.idProof[0].path;
    if (req.files?.license) update.license = req.files.license[0].path;
    if (req.files?.shopDocs) update.shopDocs = req.files.shopDocs[0].path;
    if (req.files?.photo) update.photo = req.files.photo[0].path;

    const vendor = await Vendor.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE vendor
exports.deleteVendor = async (req, res) => {
  await Vendor.findByIdAndDelete(req.params.id);
  res.json({ message: "Vendor deleted" });
};

// LOGIN
exports.loginVendor = async (req, res) => {
  const { mobile } = req.body;
  const vendor = await Vendor.findOne({ mobile });

  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  if (vendor.status !== "active") return res.status(403).json({ error: "Inactive" });

  res.json(vendor);
};

// DASHBOARD
exports.vendorDashboard = async (req, res) => {
  const vendorId = req.params.vendorId;

  const totalProducts = await Product.countDocuments({ vendorId });
  const totalOrders = await Order.countDocuments({ vendorId });
  const customers = await Order.distinct("customer.phone", { vendorId });
  const orders = await Order.find({ vendorId });

  const revenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  res.json({
    totalProducts,
    totalOrders,
    totalCustomers: customers.length,
    totalRevenue: revenue,
  });
};
