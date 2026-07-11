const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { uploadToCloudinary } = require("../config/cloudinary");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";

async function run() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected successfully!");

    // Find all products that have a Base64 image
    const products = await Product.find({
      $or: [
        { imageUrl: { $regex: /^data:/ } },
        { "images.0": { $exists: false }, imageUrl: { $regex: /^data:/ } }
      ]
    });

    console.log(`Found ${products.length} products to migrate.`);

    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      console.log(`[${i + 1}/${products.length}] Migrating product: "${product.name}" (${product._id})`);

      try {
        const base64Str = product.imageUrl;
        
        // Convert Base64 data URI to Buffer
        const match = base64Str.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) {
          console.warn(`  Invalid Base64 format for product ${product._id}, skipping.`);
          continue;
        }

        const buffer = Buffer.from(match[2], "base64");
        
        // Upload to Cloudinary
        console.log("  Uploading image to Cloudinary...");
        const uploadResult = await uploadToCloudinary(buffer);
        console.log(`  Uploaded! URL: ${uploadResult.url}`);

        // Update product schema
        product.images = [uploadResult];
        
        await product.save();
        console.log("  Successfully updated product in MongoDB!");
      } catch (err) {
        console.error(`  Failed to migrate product ${product._id}:`, err);
      }
    }

    console.log("Migration complete!");
  } catch (err) {
    console.error("Migration error:", err);
  } finally {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
}

run();
