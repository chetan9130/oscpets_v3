const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const notificationService = require("../services/notificationService");
const User = require("../models/User");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");

async function runTest() {
  console.log("🚀 Starting Notification System Verification Test...");
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(" Connected to MongoDB");

  // 1. Create or fetch test user
  let testUser = await User.findOne({ email: "test_notif@oscpets.com" });
  if (!testUser) {
    testUser = await User.create({
      firstName: "Test",
      lastName: "User",
      email: "test_notif@oscpets.com",
      phone: "+919876543210",
      password: "hashedpassword123",
      role: "user",
    });
  }
  console.log("✅ Test user ready:", testUser._id);

  // 2. Register Push Token
  const pushRes = await notificationService.registerPushToken(
    testUser._id,
    "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
    "expo"
  );
  console.log("✅ Push Token Registered:", pushRes.token);

  // 3. Send Notification to User
  const notif = await notificationService.sendToUser({
    userId: testUser._id,
    type: "ORDER_PLACED",
    category: "order",
    title: "🛒 Order Placed Successfully",
    message: "Your order #OSC12345678 has been placed.",
    referenceType: "Order",
    priority: "high",
    channels: ["in-app", "socket", "push"],
  });
  console.log("✅ Notification Created:", notif._id, "Title:", notif.title);

  // 4. Retrieve unread count
  const unreadCount = await notificationService.getUnreadCount(testUser._id);
  console.log("✅ Unread count:", unreadCount);

  // 5. Query user notifications
  const userNotifs = await notificationService.getUserNotifications(testUser._id, {
    page: 1,
    limit: 10,
  });
  console.log("✅ Fetched user notifications:", userNotifs.total, "items on page 1");

  // 6. Mark as read
  await notificationService.markAsRead(notif._id, testUser._id);
  const unreadAfter = await notificationService.getUnreadCount(testUser._id);
  console.log("✅ Unread count after marking read:", unreadAfter);

  // 7. Update and get preferences
  await notificationService.updatePreferences(testUser._id, {
    orderNotifications: true,
    appointmentNotifications: true,
    meetingReminders: true,
    emailNotifications: false,
  });
  const prefs = await notificationService.getPreferences(testUser._id);
  console.log("✅ Updated preferences:", prefs);

  // Clean up test notifications
  await Notification.deleteMany({ recipient: testUser._id });
  console.log("🎉 All notification system backend tests passed successfully!");
  process.exit(0);
}

runTest().catch((err) => {
  console.error("❌ Notification test failed:", err);
  process.exit(1);
});
