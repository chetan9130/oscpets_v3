/**
 * Verification of Mobile Push Token Registration and Order Cancellation Flow
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const User = require("../models/User");
const PushToken = require("../models/PushToken");
const Notification = require("../models/Notification");
const notificationService = require("../services/notificationService");
const { initNotificationSocket } = require("../sockets/notificationSocket");

async function runTest() {
  console.log("==========================================================");
  console.log("  TESTING MOBILE PUSH TOKEN REGISTRATION & NOTIFICATION   ");
  console.log("==========================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

  // Look for target user or create a dedicated test user
  let targetUser = await User.findOne({ email: "chetansonawone1260@gmail.com" });
  if (!targetUser) {
    targetUser = await User.create({
      firstName: "Chetan",
      lastName: "Sonawane",
      email: "chetansonawone1260@gmail.com",
      phone: "9876543210",
      password: "hashed_password",
      role: "user",
    });
  }

  console.log(` Target User: ${targetUser._id} (${targetUser.email})`);

  try {
    // -----------------------------------------------------------------
    // STEP 1: Mobile App Generates & Registers Push Token via API
    // -----------------------------------------------------------------
    console.log("\n[STEP 1] Mobile App registers push token with backend");
    const mobileDevicePushToken = `fcm_device_token_${targetUser._id}_${Date.now()}`;
    const registered = await notificationService.registerPushToken(
      targetUser._id,
      mobileDevicePushToken,
      "android",
      "Pixel_7_Pro"
    );

    if (!registered || !registered.isActive) {
      throw new Error("Push token registration failed");
    }
    console.log(`✅ Push token saved in MongoDB for User ${targetUser._id}: active = ${registered.isActive}`);

    // Verify token exists in database
    const tokenCount = await PushToken.countDocuments({ userId: targetUser._id, isActive: true });
    console.log(` Active push tokens in MongoDB for User: ${tokenCount}`);
    if (tokenCount < 1) {
      throw new Error("Expected at least 1 active push token in MongoDB!");
    }

    // -----------------------------------------------------------------
    // STEP 2: Trigger Order Cancellation Notification
    // -----------------------------------------------------------------
    console.log("\n[STEP 2] Order Cancellation triggers Notification");
    const orderNotification = await notificationService.sendToUser({
      userId: targetUser._id,
      type: "ORDER_CANCELLED",
      category: "order",
      title: "❌ Order Cancelled",
      message: "Your order #OSC59469288 has been cancelled.",
      referenceId: new mongoose.Types.ObjectId(),
      referenceType: "Order",
      channels: ["in-app", "socket", "push"],
    });

    if (!orderNotification) {
      throw new Error("Order notification returned null");
    }
    console.log("✅ Order notification created in MongoDB:", orderNotification._id);
    console.log("   Recipient:", orderNotification.recipient);
    console.log("   Title:", orderNotification.title);

    console.log("\n==========================================================");
    console.log("   PUSH TOKEN REGISTRATION & DISPATCH SUCCESSFUL!         ");
    console.log("==========================================================\n");
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runTest().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
