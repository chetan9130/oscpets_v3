const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const returnService = require("../services/return.service");
const Return = require("../models/Return");
const upload = require("../middleware/upload");
const { uploadToCloudinary } = require("../config/cloudinary");

/**
 * 1. Submit Return Request (Customer)
 * Supports multipart/form-data with evidence images
 */
router.post("/returns", upload.array("images", 5), async (req, res) => {
  try {
    let { orderId, userId, items, customer } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    let currentUserId =
      (userId && userId !== "undefined" && userId !== "null" ? userId : null) ||
      req.user?._id ||
      req.user?.id ||
      (req.body.customer && req.body.customer.userId) ||
      "user_current";

    // Parse items if passed as string in multipart form
    let parsedItems = items;
    if (typeof items === "string") {
      try {
        parsedItems = JSON.parse(items);
      } catch (e) {
        return res.status(400).json({ error: "Invalid JSON format for items array" });
      }
    }

    if (!parsedItems || !Array.isArray(parsedItems) || parsedItems.length === 0) {
      return res.status(400).json({ error: "At least one item must be specified for return" });
    }

    let parsedCustomer = customer;
    if (typeof customer === "string") {
      try {
        parsedCustomer = JSON.parse(customer);
      } catch (e) {}
    }

    // Upload uploaded image files to Cloudinary if provided
    const uploadedUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const cloudResult = await uploadToCloudinary(file.buffer, "returns");
          if (cloudResult && cloudResult.url) {
            uploadedUrls.push(cloudResult.url);
          }
        } catch (uploadErr) {
          console.warn("⚠️ Return image upload to Cloudinary note:", uploadErr.message);
        }
      }
    }

    // Attach uploaded images to items if item didn't already have images
    const processedItems = parsedItems.map((item) => ({
      ...item,
      images: Array.isArray(item.images) && item.images.length > 0 ? item.images : uploadedUrls,
    }));

    const io = req.app.get("io");
    const result = await returnService.createReturnRequest({
      userId: currentUserId,
      orderId,
      items: processedItems,
      customer: parsedCustomer || {},
      io,
    });

    res.status(201).json({
      success: true,
      message: "Return request submitted successfully",
      return: result,
    });
  } catch (err) {
    console.error("Create Return Error:", err.message);
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 2. Get Returns for Current / Specified User
 */
router.get(["/returns", "/returns/my", "/returns/user/:userId"], async (req, res) => {
  try {
    const userId = req.params.userId || req.user?._id || req.user?.id || req.query.userId;
    if (!userId || userId === "undefined") {
      return res.json({ success: true, returns: [] });
    }

    const returns = await Return.find({ userId: userId.toString() })
      .populate("orderId")
      .populate("vendorId", "name shopName email mobile")
      .populate("pickup.deliveryPartner", "name phone email")
      .sort({ createdAt: -1 });

    res.json({ success: true, returns });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. Get Returns for a Specific Order
 */
router.get("/returns/order/:orderId", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    const returns = await Return.find({ orderId: req.params.orderId })
      .populate("vendorId", "name shopName")
      .populate("pickup.deliveryPartner", "name phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, returns });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. Get Single Return by ID
 */
router.get("/returns/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: "Invalid return ID" });
    }

    const returnDoc = await Return.findById(req.params.id)
      .populate("orderId")
      .populate("vendorId", "name shopName email mobile")
      .populate("pickup.deliveryPartner", "name phone email");

    if (!returnDoc) {
      return res.status(404).json({ error: "Return record not found" });
    }

    res.json({ success: true, return: returnDoc });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 5. Cancel Return (Customer)
 */
router.patch("/returns/:id/cancel", async (req, res) => {
  try {
    const { userId, reason } = req.body;
    const currentUserId = userId || req.user?._id;
    if (!currentUserId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const io = req.app.get("io");
    const result = await returnService.cancelReturn({
      returnId: req.params.id,
      userId: currentUserId,
      reason,
      io,
    });

    res.json({ success: true, message: "Return request cancelled", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 6. Get Returns by Vendor
 */
router.get(["/vendor/returns", "/returns/vendor/:vendorId"], async (req, res) => {
  try {
    const vendorId = req.params.vendorId || req.query.vendorId || req.user?._id;
    if (!vendorId) {
      return res.status(400).json({ error: "Vendor ID is required" });
    }

    const returns = await Return.find({ vendorId })
      .populate("orderId")
      .populate("pickup.deliveryPartner", "name phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, returns });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 7. Admin: Get All Returns (with filters & search)
 */
router.get("/admin/returns", async (req, res) => {
  try {
    const { status, vendorId, search, page = 1, limit = 50 } = req.query;
    const query = {};

    if (status && status !== "ALL") {
      query.status = status;
    }

    if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
      query.vendorId = vendorId;
    }

    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: "i" } },
        { "customer.name": { $regex: search, $options: "i" } },
        { "customer.phone": { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [returns, total] = await Promise.all([
      Return.find(query)
        .populate("orderId", "totalAmount paymentMethod paymentStatus")
        .populate("vendorId", "name shopName email")
        .populate("pickup.deliveryPartner", "name phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Return.countDocuments(query),
    ]);

    res.json({
      success: true,
      returns,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 8. Admin: Approve Return
 */
router.patch(["/admin/returns/:id/approve", "/returns/:id/approve"], async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await returnService.approveReturn({
      returnId: req.params.id,
      actorRole: req.user?.role || "admin",
      actorId: req.user?._id || "admin",
      io,
    });
    res.json({ success: true, message: "Return approved successfully", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 9. Admin: Reject Return
 */
router.patch(["/admin/returns/:id/reject", "/returns/:id/reject"], async (req, res) => {
  try {
    const { rejectionReason, reason } = req.body;
    const io = req.app.get("io");
    const result = await returnService.rejectReturn({
      returnId: req.params.id,
      rejectionReason: rejectionReason || reason || "Does not meet return criteria",
      actorRole: req.user?.role || "admin",
      actorId: req.user?._id || "admin",
      io,
    });
    res.json({ success: true, message: "Return rejected", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 10. Admin: Assign Pickup to Delivery Partner
 */
router.patch(["/admin/returns/:id/assign-pickup", "/returns/:id/assign-pickup"], async (req, res) => {
  try {
    const { deliveryPartnerId } = req.body;
    if (!deliveryPartnerId) {
      return res.status(400).json({ error: "Delivery Partner ID is required" });
    }

    const io = req.app.get("io");
    const result = await returnService.assignPickup({
      returnId: req.params.id,
      deliveryPartnerId,
      actorRole: req.user?.role || "admin",
      actorId: req.user?._id || "admin",
      io,
    });

    res.json({ success: true, message: "Pickup assigned successfully", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 11. Delivery Partner: Mark Picked Up
 */
router.patch(["/delivery/returns/:id/picked-up", "/returns/:id/picked-up"], async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await returnService.markPickedUp({
      returnId: req.params.id,
      actorRole: "delivery",
      actorId: req.user?._id || req.body.agentId,
      io,
    });
    res.json({ success: true, message: "Marked as picked up", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 12. Delivery Partner / Admin: Mark Received at Facility
 */
router.patch(["/delivery/returns/:id/received", "/returns/:id/received"], async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await returnService.markReceived({
      returnId: req.params.id,
      actorRole: req.user?.role || "delivery",
      actorId: req.user?._id || req.body.agentId,
      io,
    });
    res.json({ success: true, message: "Marked as received", return: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 13. Admin: Trigger / Execute Refund
 */
router.post(["/admin/returns/:id/refund", "/returns/:id/refund"], async (req, res) => {
  try {
    const { reason } = req.body;
    const io = req.app.get("io");
    const result = await returnService.processReturnRefund({
      returnId: req.params.id,
      actorRole: req.user?.role || "admin",
      actorId: req.user?._id || "admin",
      reason: reason || "Product return refund approved",
      io,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * 14. Delivery Partner: Get Assigned Pickups
 */
router.get("/delivery/returns/assigned/:partnerId", async (req, res) => {
  try {
    const returns = await Return.find({
      "pickup.deliveryPartner": req.params.partnerId,
      status: { $in: ["PICKUP_ASSIGNED", "PICKED_UP"] },
    })
      .populate("orderId")
      .populate("vendorId", "name shopName mobile")
      .sort({ updatedAt: -1 });

    res.json({ success: true, returns });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
