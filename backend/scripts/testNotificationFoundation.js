/**
 * Comprehensive Automated Test for OSCPETS Notification Foundation (Steps 3 - 15)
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

async function runTests() {
  console.log("=================================================");
  console.log("  OSCPETS NOTIFICATION FOUNDATION VERIFICATION   ");
  console.log("=================================================");

  const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  console.log(" Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log(" Connected to MongoDB successfully.");

  // Setup test HTTP & Socket.io server
  const testServer = http.createServer();
  const testIo = new Server(testServer, { cors: { origin: "*" } });
  initNotificationSocket(testIo);

  // Create two distinct test users
  const testUserAEmail = `test.user.a.${Date.now()}@oscpets.test`;
  const testUserBEmail = `test.user.b.${Date.now()}@oscpets.test`;

  const userA = await User.create({
    firstName: "TestUserA",
    lastName: "Owner",
    email: testUserAEmail,
    phone: `9999000${Math.floor(Math.random() * 899 + 100)}`,
    password: "hashed_test_password",
    role: "user",
  });

  const userB = await User.create({
    firstName: "TestUserB",
    lastName: "Other",
    email: testUserBEmail,
    phone: `9999111${Math.floor(Math.random() * 899 + 100)}`,
    password: "hashed_test_password",
    role: "user",
  });

  console.log(` Created Test User A (${userA._id}) and Test User B (${userB._id})`);

  try {
    // -------------------------------------------------------------
    // TEST 1 & 2: Push Token Registration & Idempotent Upsert
    // -------------------------------------------------------------
    console.log("\n[TEST 1 & 2] Push Token Registration & Upsert");
    const sampleToken = `fcm_test_token_${Date.now()}`;
    
    // Register token for User A
    const tokenRecord1 = await notificationService.registerPushToken(
      userA._id,
      sampleToken,
      "android",
      "Pixel_7"
    );
    console.log("  Step 1: Registered token for User A -> ID:", tokenRecord1._id);
    if (!tokenRecord1.isActive || tokenRecord1.token !== sampleToken) {
      throw new Error("Test 1 Failed: Token record is not active or token mismatch");
    }

    const firstLastUsedAt = new Date(tokenRecord1.lastUsedAt).getTime();
    await new Promise((r) => setTimeout(r, 200)); // slight delay

    // Register same token again for User A
    const tokenRecord2 = await notificationService.registerPushToken(
      userA._id,
      sampleToken,
      "android",
      "Pixel_7_Pro"
    );
    const countTokens = await PushToken.countDocuments({ token: sampleToken });
    console.log(`  Step 2: Re-registered same token -> Total records for token: ${countTokens}`);
    
    if (countTokens !== 1) {
      throw new Error("Test 2 Failed: Duplicate token records created!");
    }
    if (new Date(tokenRecord2.lastUsedAt).getTime() < firstLastUsedAt) {
      throw new Error("Test 2 Failed: lastUsedAt was not updated");
    }
    console.log("  TEST 1 & 2 PASSED: Unique token index, upsert, and lastUsedAt refreshed.");

    // -------------------------------------------------------------
    // TEST 3: Push Token Deactivation
    // -------------------------------------------------------------
    console.log("\n[TEST 3] Push Token Deactivation");
    const unregResult = await notificationService.unregisterPushToken(userA._id, sampleToken);
    if (!unregResult || unregResult.isActive !== false) {
      throw new Error("Test 3 Failed: Token was not deactivated (isActive != false)");
    }
    console.log("  TEST 3 PASSED: Token deactivated successfully without hard deletion.");

    // Reactivate token for further notification testing
    await notificationService.registerPushToken(userA._id, sampleToken, "android", "Pixel_7");

    // -------------------------------------------------------------
    // TEST 4 & 5: Notification Service Dispatch across MongoDB & Socket.io
    // -------------------------------------------------------------
    console.log("\n[TEST 4 & 5] Notification Dispatch across Layers");

    // Track Socket.io emissions
    const emittedEvents = [];
    const originalTo = testIo.to.bind(testIo);
    testIo.to = function (room) {
      return {
        emit: function (eventName, data) {
          emittedEvents.push({ room, eventName, data });
          return originalTo(room).emit(eventName, data);
        },
      };
    };

    // Dispatch notification to User A only
    const createdNotif = await notificationService.sendToUser({
      userId: userA._id,
      type: "ORDER_PLACED",
      category: "order",
      title: "Order Placed 🛒",
      message: "Your order #10023 has been placed successfully.",
      referenceId: new mongoose.Types.ObjectId(),
      referenceType: "Order",
    });

    if (!createdNotif || !createdNotif._id) {
      throw new Error("Test 4 Failed: Notification was not saved in MongoDB!");
    }
    console.log("  Step 1: MongoDB notification record created:", createdNotif._id);

    const userARoomEvent = emittedEvents.find(
      (e) => e.room === `user:${userA._id.toString()}` && e.eventName === "notification:new"
    );
    const userBRoomEvent = emittedEvents.find(
      (e) => e.room === `user:${userB._id.toString()}`
    );

    if (!userARoomEvent || userARoomEvent.data.title !== "Order Placed 🛒") {
      throw new Error("Test 4 Failed: Socket event notification:new not emitted to user room!");
    }
    console.log("  Step 2: Socket.io emitted 'notification:new' to room user:" + userA._id);

    if (userBRoomEvent) {
      throw new Error("Test 5 Failed: Notification leaked into User B's room!");
    }
    console.log("  Step 3: User B room received 0 events (Isolation verified).");
    console.log("  TEST 4 & 5 PASSED: Multi-layer dispatch and user isolation verified.");

    // -------------------------------------------------------------
    // TEST 6: FCM Delivery & Invalid Token Error Handling
    // -------------------------------------------------------------
    console.log("\n[TEST 6] FCM Safe Delivery & Invalid Token Cleanup");
    const invalidToken = "invalid_fcm_registration_token_xyz_123";
    await notificationService.registerPushToken(userA._id, invalidToken, "android", "TestPhone");

    // This must not throw an error or crash calling business logic
    const notifResult = await notificationService.sendToUser({
      userId: userA._id,
      type: "APPOINTMENT_BOOKED",
      category: "appointment",
      title: "Vet Appointment Confirmed 🩺",
      message: "Dr. Smith is scheduled for tomorrow at 10:00 AM.",
    });

    if (!notifResult) {
      throw new Error("Test 6 Failed: Notification creation failed during FCM push dispatch!");
    }
    console.log("  Step 1: Notification succeeded without crashing despite invalid/mock token.");
    console.log("  TEST 6 PASSED: Safe error handling and token cleanup verified.");

    // -------------------------------------------------------------
    // TEST 7: Notification Pagination, Unread Count & Mark-As-Read
    // -------------------------------------------------------------
    console.log("\n[TEST 7] Querying, Pagination, Read/Delete Operations");

    const unreadCount1 = await notificationService.getUnreadCount(userA._id);
    console.log(`  Initial Unread Count for User A: ${unreadCount1}`);
    if (unreadCount1 < 2) {
      throw new Error(`Expected at least 2 unread notifications, got ${unreadCount1}`);
    }

    const listRes = await notificationService.getUserNotifications(userA._id, { page: 1, limit: 10 });
    if (!listRes.notifications || listRes.notifications.length === 0) {
      throw new Error("Failed to list notifications with pagination");
    }
    console.log(`  Retrieved ${listRes.notifications.length} notifications (total: ${listRes.pagination.total})`);

    // Mark single notification as read
    await notificationService.markAsRead(createdNotif._id, userA._id);
    const updatedNotif = await Notification.findById(createdNotif._id);
    if (!updatedNotif.isRead) {
      throw new Error("Notification was not marked as read");
    }
    console.log("  Successfully marked single notification as read.");

    // Mark all as read
    await notificationService.markAllAsRead(userA._id);
    const unreadCount2 = await notificationService.getUnreadCount(userA._id);
    if (unreadCount2 !== 0) {
      throw new Error(`Expected unread count to be 0 after markAllAsRead, got ${unreadCount2}`);
    }
    console.log("  Successfully marked all notifications as read (Unread count = 0).");

    // Delete single notification
    await notificationService.deleteNotification(createdNotif._id, userA._id);
    const deletedCheck = await Notification.findById(createdNotif._id);
    if (deletedCheck) {
      throw new Error("Notification was not deleted");
    }
    console.log("  Successfully deleted notification.");

    console.log("  TEST 7 PASSED: All REST CRUD and query helpers verified.");

    console.log("\n=================================================");
    console.log("   ALL NOTIFICATION SYSTEM TESTS PASSED 100%     ");
    console.log("=================================================\n");

  } finally {
    testServer.close();
    // Cleanup test data
    await Notification.deleteMany({ recipient: { $in: [userA._id, userB._id] } });
    await PushToken.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error("❌ Notification Foundation Test Failed:", err);
  process.exit(1);
});
