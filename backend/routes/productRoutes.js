const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const upload = require("../middleware/upload");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Create product (vendor/seller endpoint)
router.post("/products", upload.any(), validate(schemas.product.create), async (req, res) => {
  try {
    const { vendorId, name, description, category, price, stock } = req.body;

    if (!vendorId || !name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Upload files to Cloudinary
    const images = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploadResult = await uploadToCloudinary(file.buffer);
        images.push(uploadResult);
      }
    }

    const product = await Product.create({
      vendorId,
      name,
      description: description || "",
      category,
      price: Number(price),
      stock: Number(stock),
      images,
    });

    res.status(201).json(product);
  } catch (err) {
    console.error("Create Product Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get products for a specific vendor
router.get("/products/vendor/:vendorId", async (req, res) => {
  try {
    const products = await Product.find({ vendorId: req.params.vendorId })
      .select("name price images imageUrl category stock createdAt description vendorId")
      .sort({ createdAt: -1 })
      .lean();
    res.json(products);
  } catch (err) {
    console.error("Fetch Products Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update product
router.put("/products/:id", upload.any(), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Update basic fields
    if (req.body.name !== undefined) product.name = req.body.name;
    if (req.body.description !== undefined) product.description = req.body.description;
    if (req.body.category !== undefined) product.category = req.body.category;
    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.stock !== undefined) product.stock = Number(req.body.stock);

    // Handle deleting images
    let deletedImageIds = [];
    if (req.body.deletedImageIds) {
      try {
        deletedImageIds = typeof req.body.deletedImageIds === "string"
          ? JSON.parse(req.body.deletedImageIds)
          : req.body.deletedImageIds;
      } catch (e) {
        deletedImageIds = Array.isArray(req.body.deletedImageIds)
          ? req.body.deletedImageIds
          : [req.body.deletedImageIds];
      }
    }

    if (deletedImageIds.length > 0) {
      for (const publicId of deletedImageIds) {
        if (publicId) {
          await deleteFromCloudinary(publicId);
          product.images = product.images.filter((img) => img.public_id !== publicId);
        }
      }
    }

    // Handle adding new images
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploadResult = await uploadToCloudinary(file.buffer);
        product.images.push(uploadResult);
      }
    }

    await product.save();
    res.json(product);
  } catch (err) {
    console.error("Update Product Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete product
router.delete("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Delete all images from Cloudinary first
    if (product.images && product.images.length > 0) {
      for (const img of product.images) {
        if (img.public_id) {
          await deleteFromCloudinary(img.public_id);
        }
      }
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error("Delete Product Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get all products (public) with pagination and optimization
router.get("/products", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { isActive: { $ne: false } };
    if (req.query.category && req.query.category !== "All") {
      filter.category = req.query.category;
    }

    const products = await Product.find(filter)
      .select("name price images imageUrl category stock createdAt description vendorId")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json(products);
  } catch (err) {
    console.error("Fetch All Products Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get single product
router.get("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add review to a product
router.post("/products/:id/reviews", validate(schemas.product.addReview), async (req, res) => {
  try {
    const { userId, userName, rating, comment } = req.body;
    if (!userId || !userName || !rating) {
      return res.status(400).json({ error: "Missing required fields: userId, userName, and rating are required." });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const review = {
      userId,
      userName,
      rating: Number(rating),
      comment: comment || "",
    };

    product.reviews.push(review);
    await product.save();

    res.status(201).json(product);
  } catch (err) {
    console.error("Add Review Error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
