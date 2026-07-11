// models/Product.js
const mongoose = require("mongoose");

const ReviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
}, { timestamps: true });

const ProductSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  name: { type: String, required: true },
  description: { type: String, default: "" },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  stock: { type: Number, required: true },
  imageUrl: { type: String, default: "" }, // Backwards compatibility for existing UI
  images: [
    {
      url: { type: String, required: true },
      public_id: { type: String, required: true },
    }
  ],
  isActive: { type: Boolean, default: true },
  reviews: { type: [ReviewSchema], default: [] },
}, { timestamps: true });

// Define Indexes for optimized search and sorting
ProductSchema.index({ category: 1 });
ProductSchema.index({ vendorId: 1 });
ProductSchema.index({ isActive: 1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ price: 1 });

// Pre-save hook to automatically keep imageUrl in sync with the first image in images array
ProductSchema.pre("save", function (next) {
  if (this.images && this.images.length > 0) {
    this.imageUrl = this.images[0].url;
  } else {
    this.imageUrl = "";
  }
  next();
});

module.exports = mongoose.model("Product", ProductSchema);

