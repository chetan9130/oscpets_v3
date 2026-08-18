const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Create Order (Checkout)
router.post("/orders/checkout", async (req, res) => {
  try {
    const { cart, customer, userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    if (!cart || cart.length === 0) {
      return res.status(400).json({ error: "Cart empty" });
    }

    // Split orders by vendor ID
    const vendorMap = {};
    for (const item of cart) {
      let vId = item.vendorId;
      
      // Self-healing: if vendorId is missing or "undefined" string, look it up in the database
      if (!vId || vId === "undefined" || vId === "null") {
        const prod = await Product.findById(item._id || item.productId).select("vendorId").lean();
        if (prod && prod.vendorId) {
          vId = prod.vendorId.toString();
        }
      }

      if (!vId || vId === "undefined" || vId === "null") {
        return res.status(400).json({ error: `Could not resolve vendor for product: ${item.name}` });
      }

      if (!vendorMap[vId]) vendorMap[vId] = [];
      vendorMap[vId].push(item);
    }

    const orders = [];

    for (const vendorId in vendorMap) {
      const rawItems = vendorMap[vendorId];
      const items = [];

      for (const i of rawItems) {
        let itemImg = i.image || i.imageUrl || "";
        let itemCategory = i.category || "Pet Product";
        
        if (!itemImg) {
          const prod = await Product.findById(i._id || i.productId).select("images imageUrl category").lean();
          if (prod) {
            itemImg = prod.imageUrl || (prod.images && prod.images[0]?.url) || "";
            if (prod.category) itemCategory = prod.category;
          }
        }

        items.push({
          productId: i._id || i.productId,
          name: i.name,
          price: Number(i.price),
          qty: Number(i.qty || i.quantity || 1),
          image: itemImg,
          category: itemCategory,
        });
      }

      const totalAmount = items.reduce((sum, i) => sum + i.price * i.qty, 0);

      const order = await Order.create({
        vendorId,
        customer: {
          userId,
          name: customer.name,
          phone: customer.phone,
          address: customer.address,
        },
        items,
        totalAmount,
        paymentMethod: req.body.paymentMethod || "cod",
        paymentStatus: req.body.paymentMethod === "online" ? "paid" : "pending",
        status: "confirmed",
      });

      orders.push(order);
    }

    res.status(201).json({ success: true, orders });
  } catch (err) {
    console.error("Order checkout error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get orders by Vendor
router.get("/orders/vendor/:vendorId", async (req, res) => {
  try {
    const orders = await Order.find({ vendorId: req.params.vendorId })
      .populate("agentId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get orders by User
router.get("/orders/user/:userId", async (req, res) => {
  try {
    const orders = await Order.find({ "customer.userId": req.params.userId })
      .populate("agentId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Single Order by ID
router.get("/orders/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("vendorId")
      .populate("agentId");
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Order Status
router.put("/orders/:id", validate(schemas.order.updateStatus), async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: "Status is required" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(order);
  } catch (err) {
    console.error("Update Order Error:", err);
    res.status(500).json({ error: err.message });
  }
});

const Vendor = require("../models/Vendor");
const DeliveryPartner = require("../models/DeliveryPartner");

// Get all orders available for delivery (only those marked "ready to pick" by vendor)
router.get("/orders/available-delivery", async (req, res) => {
  try {
    const orders = await Order.find({
      status: "ready_to_pick",
      agentId: null
    }).populate("vendorId").sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get orders assigned to a specific delivery partner (agent)
router.get("/orders/agent/:agentId", async (req, res) => {
  try {
    const orders = await Order.find({ agentId: req.params.agentId })
      .populate("vendorId")
      .sort({ updatedAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Accept delivery of an order by agent
router.put("/orders/:id/accept-delivery", async (req, res) => {
  try {
    const { agentId } = req.body;
    if (!agentId) {
      return res.status(400).json({ error: "Agent ID is required" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { agentId, status: "confirmed" },
      { new: true }
    ).populate("vendorId").populate("agentId");

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json({ success: true, message: "Delivery accepted", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
