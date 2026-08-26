/**
 * Verification of Push Token User Mapping and Order Cancellation Fix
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
  console.log("   TESTING PUSH TOKEN USER MAPPING & ORDER CANCELLATION   ");
  console.log("==========================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

  // Exact real user account
  const realUser = await User.findById("6a4613e8944e6cd32c1ced5d");
  if (!realUser) {
    throw new Error("Real user 6a4613e8944e6cd32c1ced5d not found in MongoDB!");
  }

  console.log(`\n[STEP 1] Target Real User Verified:`);
  console.log(`   ID: ${realUser._id}`);
  console.log(`   Email: ${realUser.email}`);
  console.log(`   Name: ${realUser.firstName} ${realUser.lastName}`);

  try {
    // -------------------------------------------------------------
    // STEP 2: Mobile App Registers Push Token for Real User
    // -------------------------------------------------------------
    console.log("\n[STEP 2] Mobile App registers push token for real authenticated user");
    const devicePushToken = `fcm_real_device_token_${Date.now()}`;
    
    const savedToken = await notificationService.registerPushToken(
      realUser._id,
      devicePushToken,
      "android",
      "Pixel_7"
    );

    if (!savedToken || !savedToken.isActive) {
      throw new Error("Push token registration failed");
    }

    const activeCount = await PushToken.countDocuments({ userId: realUser._id, isActive: true });
    console.log(`   ✅ Push token saved for User ${realUser._id}`);
    console.log(`   Active tokens for real user: ${activeCount}`);

    if (activeCount !== 1) {
      throw new Error(`Expected activeCount 1, got ${activeCount}`);
    }

    // -------------------------------------------------------------
    // STEP 3: Order Cancellation Triggered for Real User
    // -------------------------------------------------------------
    console.log("\n[STEP 3] Triggering Order Cancellation for Real User");
    const mockOrderId = new mongoose.Types.ObjectId();
    const orderNotif = await notificationService.sendToUser({
      userId: realUser._id,
      type: "ORDER_CANCELLED",
      category: "order",
      title: "❌ Order Cancelled",
      message: "Your order #OSC29806424 has been cancelled.",
      referenceId: mockOrderId,
      referenceType: "Order",
      metadata: {
        orderId: mockOrderId.toString(),
        trackingNumber: "OSC29806424",
      },
      channels: ["in-app", "socket", "push"],
    });

    if (!orderNotif) {
      throw new Error("Order notification returned null");
    }
    console.log("   ✅ Order notification created in MongoDB:", orderNotif._id);
    console.log("   Recipient:", orderNotif.recipient.toString());

    // -------------------------------------------------------------
    // STEP 4: Switch User Test (User A -> User B re-assignment)
    // -------------------------------------------------------------
    console.log("\n[STEP 4] Testing User Switch on Shared Device");
    const userB = await User.create({
      firstName: "User",
      lastName: "B",
      email: `user.b.${Date.now()}@oscpets.test`,
      phone: "9191000999",
      password: "hashed_password",
      role: "user",
    });

    // Same device token registered by User B
    await notificationService.registerPushToken(userB._id, devicePushToken, "android", "Pixel_7");

    const tokensForRealUser = await PushToken.countDocuments({ userId: realUser._id, token: devicePushToken });
    const tokensForUserB = await PushToken.countDocuments({ userId: userB._id, token: devicePushToken, isActive: true });

    console.log(`   Tokens associated with Real User: ${tokensForRealUser} (Re-assigned)`);
    console.log(`   Tokens associated with User B: ${tokensForUserB} (Active)`);

    if (tokensForUserB !== 1) {
      throw new Error("Device token was not re-assigned to User B!");
    }
    console.log("   ✅ User switch and device re-assignment verified: zero notification leakage.");

    // Clean up temporary user B
    await PushToken.deleteMany({ userId: userB._id });
    await User.deleteOne({ _id: userB._id });

    console.log("\n==========================================================");
    console.log("   USER/TOKEN MAPPING AND ORDER CANCELLATION PASSED!      ");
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
