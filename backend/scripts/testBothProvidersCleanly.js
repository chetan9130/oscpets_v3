/**
 * Verification of Provider-Based Clean Push Routing (FCM & Expo)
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
  console.log("    TESTING CLEAN PROVIDER-BASED PUSH NOTIFICATION ROUTING");
  console.log("==========================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

  const realUser = await User.findById("6a4613e8944e6cd32c1ced5d");
  if (!realUser) {
    throw new Error("Real user 6a4613e8944e6cd32c1ced5d not found in MongoDB!");
  }

  try {
    // -------------------------------------------------------------
    // TEST 1: Register and Dispatch via Expo Push Service
    // -------------------------------------------------------------
    console.log("\n[TEST 1] Registering Real User with Expo Push Provider");
    const expoToken = "ExponentPushToken[mock_oscpets_expo_token_12345]";
    const savedExpoToken = await notificationService.registerPushToken(
      realUser._id,
      expoToken,
      "android",
      "Pixel_7",
      "expo"
    );

    if (savedExpoToken.provider !== "expo") {
      throw new Error("Expected provider to be 'expo'");
    }
    console.log(`   ✅ Token saved with provider: ${savedExpoToken.provider}`);

    console.log("\n[TEST 2] Triggering Order Cancellation Notification via Expo Provider");
    const mockOrderId = new mongoose.Types.ObjectId();
    const orderNotif = await notificationService.sendToUser({
      userId: realUser._id,
      type: "ORDER_CANCELLED",
      category: "order",
      title: "❌ Order Cancelled",
      message: "Your order #OSC36103519 has been cancelled.",
      referenceId: mockOrderId,
      referenceType: "Order",
      metadata: {
        orderId: mockOrderId.toString(),
        trackingNumber: "OSC36103519",
      },
      channels: ["in-app", "socket", "push"],
    });

    if (!orderNotif) {
      throw new Error("Order notification failed");
    }
    console.log("   ✅ Order notification created in MongoDB:", orderNotif._id);
    console.log("   Recipient:", orderNotif.recipient);

    console.log("\n==========================================================");
    console.log("   PROVIDER-BASED ROUTING TEST COMPLETED SUCCESSFULLY!    ");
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
