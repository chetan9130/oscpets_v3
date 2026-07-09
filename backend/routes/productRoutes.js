const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const upload = require("../middleware/upload");

// Create product (vendor/seller endpoint)
router.post("/products", upload.single("image"), async (req, res) => {
  try {
    const { vendorId, name, description, category, price, stock } = req.body;

    if (!vendorId || !name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const product = await Product.create({
      vendorId,
      name,
      description: description || "",
      category,
      price: Number(price),
      stock: Number(stock),
      imageUrl: req.file ? req.file.path.replace(/\\/g, "/") : "",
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
    const products = await Product.find({ vendorId: req.params.vendorId }).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("Fetch Products Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Update product
router.put("/products/:id", upload.single("image"), async (req, res) => {
  try {
    const updateData = {
      name: req.body.name,
      description: req.body.description || "",
      category: req.body.category,
      price: req.body.price !== undefined ? Number(req.body.price) : undefined,
      stock: req.body.stock !== undefined ? Number(req.body.stock) : undefined,
    };

    // remove undefined keys
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    if (req.file) updateData.imageUrl = req.file.path.replace(/\\/g, "/");

    const updated = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(updated);
  } catch (err) {
    console.error("Update Product Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete product
router.delete("/products/:id", async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error("Delete Product Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get all products (public)
router.get("/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("Fetch All Products Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get single product
router.get("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add review to a product
router.post("/products/:id/reviews", async (req, res) => {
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
