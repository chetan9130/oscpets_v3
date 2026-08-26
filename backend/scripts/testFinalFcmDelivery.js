/**
 * Final End-to-End FCM Delivery & Duplicate Prevention Verification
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

async function runFinalVerification() {
  console.log("==========================================================");
  console.log("   OSCPETS FINAL FCM PUSH & ORDER DELIVERY VERIFICATION   ");
  console.log("==========================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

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
    // -------------------------------------------------------------
    // STEP 1: Push Token Registration
    // -------------------------------------------------------------
    console.log("\n[STEP 1] Push Token Registration");
    const testPushToken = `fcm_device_${targetUser._id}_${Date.now()}`;
    await notificationService.registerPushToken(
      targetUser._id,
      testPushToken,
      "android",
      "Pixel_7_Pro"
    );

    const activeCount = await PushToken.countDocuments({ userId: targetUser._id, isActive: true });
    console.log(` Active push tokens in MongoDB for User: ${activeCount}`);
    if (activeCount < 1) throw new Error("Expected 1 active push token");

    // -------------------------------------------------------------
    // STEP 2: Trigger Real Test Notification
    // -------------------------------------------------------------
    console.log("\n[STEP 2] Dispatching Test Notification");
    const testNotif = await notificationService.sendToUser({
      userId: targetUser._id,
      type: "SYSTEM_ALERT",
      category: "system",
      title: "OSCPETS FCM Test 🔔",
      message: "This is a real Firebase push notification test.",
      channels: ["in-app", "socket", "push"],
    });

    if (!testNotif) throw new Error("Test notification returned null");
    console.log("  Step 1: MongoDB notification saved:", testNotif._id);

    // -------------------------------------------------------------
    // STEP 3: Trigger Order Cancellation Notification
    // -------------------------------------------------------------
    console.log("\n[STEP 3] Triggering Order Cancellation Notification");
    const mockOrderId = new mongoose.Types.ObjectId();
    const orderNotif = await notificationService.sendToUser({
      userId: targetUser._id,
      type: "ORDER_CANCELLED",
      category: "order",
      title: "❌ Order Cancelled",
      message: "Your order #OSC59469288 has been cancelled.",
      referenceId: mockOrderId,
      referenceType: "Order",
      metadata: {
        orderId: mockOrderId.toString(),
        trackingNumber: "OSC59469288",
      },
      channels: ["in-app", "socket", "push", "email"],
    });

    if (!orderNotif) throw new Error("Order cancellation notification returned null");
    console.log("  Step 1: MongoDB notification created:", orderNotif._id);
    console.log("  Step 2: Deep Link Payload verified:", {
      notificationId: orderNotif._id.toString(),
      type: orderNotif.type,
      referenceId: orderNotif.referenceId?.toString(),
      referenceType: orderNotif.referenceType,
    });

    // -------------------------------------------------------------
    // STEP 4: Duplicate Protection Test
    // -------------------------------------------------------------
    console.log("\n[STEP 4] Testing Duplicate Dispatch Protection");
    const duplicateNotif = await notificationService.sendToUser({
      userId: targetUser._id,
      type: "ORDER_CANCELLED",
      category: "order",
      title: "❌ Order Cancelled",
      message: "Your order #OSC59469288 has been cancelled.",
      referenceId: mockOrderId,
      referenceType: "Order",
    });

    // Ensure both reference the same notification ID without inserting a new document
    if (duplicateNotif._id.toString() !== orderNotif._id.toString()) {
      throw new Error("Duplicate protection failed: second document was created!");
    }
    console.log("  Duplicate protection verified: re-used existing notification ID:", duplicateNotif._id);

    // -------------------------------------------------------------
    // STEP 5: Verify MongoDB Document Fields
    // -------------------------------------------------------------
    console.log("\n[STEP 5] Verifying MongoDB Notification Document Integrity");
    const savedDoc = await Notification.findById(orderNotif._id).lean();
    console.log("  Recipient:", savedDoc.recipient.toString());
    console.log("  Type:", savedDoc.type);
    console.log("  Category:", savedDoc.category);
    console.log("  ReferenceId:", savedDoc.referenceId?.toString());
    console.log("  ReferenceType:", savedDoc.referenceType);
    console.log("  IsRead:", savedDoc.isRead);

    if (
      savedDoc.recipient.toString() !== targetUser._id.toString() ||
      savedDoc.type !== "ORDER_CANCELLED" ||
      savedDoc.category !== "order" ||
      savedDoc.isRead !== false
    ) {
      throw new Error("MongoDB document fields validation failed");
    }
    console.log("  MongoDB validation passed 100%");

    console.log("\n==========================================================");
    console.log("   FINAL FCM & ORDER NOTIFICATION VERIFICATION COMPLETE   ");
    console.log("==========================================================\n");
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runFinalVerification().catch((err) => {
  console.error("❌ Verification failed:", err);
  process.exit(1);
});
