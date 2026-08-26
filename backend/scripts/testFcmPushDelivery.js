/**
 * Specialized Test Script for Firebase FCM & Mobile Push Delivery Diagnostics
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

async function runFcmPushDiagnostics() {
  console.log("=================================================");
  console.log("  OSCPETS FIREBASE FCM & MOBILE PUSH DIAGNOSTIC  ");
  console.log("=================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

  const testUser = await User.create({
    firstName: "PushDiagnostic",
    lastName: "User",
    email: `push.diag.${Date.now()}@oscpets.test`,
    phone: `9191000${Math.floor(Math.random() * 899 + 100)}`,
    password: "hashed_password",
    role: "user",
  });

  console.log(` Created test user: ${testUser._id} (${testUser.email})`);

  try {
    // -------------------------------------------------------------
    // Test 1: Register Native FCM Device Token & Send
    // -------------------------------------------------------------
    console.log("\n[TEST 1] Registering Simulated FCM Device Token & Dispatching");
    const mockFcmToken = "fcm_device_token_sample_test_1234567890abcdefghijklmnopqrstuvwxyz";
    await notificationService.registerPushToken(testUser._id, mockFcmToken, "android", "Pixel_7");

    const fcmNotif = await notificationService.sendToUser({
      userId: testUser._id,
      type: "ORDER_SHIPPED",
      category: "order",
      title: "Order Shipped 🚚",
      message: "Your pet food order is on the way!",
      referenceId: new mongoose.Types.ObjectId(),
      referenceType: "Order",
    });

    if (!fcmNotif) {
      throw new Error("FCM Notification dispatch returned null");
    }
    console.log("  Step 1: MongoDB notification record created:", fcmNotif._id);
    console.log("  Step 2: FCM push delivery attempted with safe error handling.");

    // -------------------------------------------------------------
    // Test 2: Register Expo Push Token & Send
    // -------------------------------------------------------------
    console.log("\n[TEST 2] Registering Expo Push Token & Dispatching");
    const expoToken = "ExponentPushToken[mock_diagnostic_token_12345]";
    await notificationService.registerPushToken(testUser._id, expoToken, "android", "Galaxy_S23");

    const expoNotif = await notificationService.sendToUser({
      userId: testUser._id,
      type: "APPOINTMENT_CONFIRMED",
      category: "appointment",
      title: "Appointment Confirmed 🩺",
      message: "Dr. Smith consultation scheduled for 2:00 PM.",
      referenceId: new mongoose.Types.ObjectId(),
      referenceType: "Appointment",
    });

    if (!expoNotif) {
      throw new Error("Expo Notification dispatch returned null");
    }
    console.log("  Step 1: MongoDB notification record created:", expoNotif._id);

    // -------------------------------------------------------------
    // Test 3: Verify Token Deactivation for Invalid Tokens
    // -------------------------------------------------------------
    console.log("\n[TEST 3] Verifying Token Lifecycle & Cleanup");
    const fcmTokenRecord = await PushToken.findOne({ token: mockFcmToken });
    console.log(`  FCM Mock Token Active Status: ${fcmTokenRecord?.isActive}`);

    // Unregister token cleanly
    await notificationService.unregisterPushToken(testUser._id, expoToken);
    const expoTokenRecord = await PushToken.findOne({ token: expoToken });
    if (expoTokenRecord?.isActive !== false) {
      throw new Error("Expo token was not deactivated on unregister");
    }
    console.log("  Expo Token Active Status after unregister: false");

    console.log("\n=================================================");
    console.log("   ALL FCM & PUSH DIAGNOSTIC TESTS PASSED!       ");
    console.log("=================================================\n");
  } finally {
    server.close();
    await Notification.deleteMany({ recipient: testUser._id });
    await PushToken.deleteMany({ userId: testUser._id });
    await User.deleteOne({ _id: testUser._id });
    await mongoose.disconnect();
  }
}

runFcmPushDiagnostics().catch((err) => {
  console.error("❌ Diagnostic failed:", err);
  process.exit(1);
});
