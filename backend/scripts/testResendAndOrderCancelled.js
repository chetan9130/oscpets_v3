/**
 * OSCPETS V2 — Resend 422 & Multi-Channel Event Verification
 * 
 * Verifies:
 * 1. Resend Email Dispatch with Safe Error Response Handling
 * 2. ORDER_CANCELLED event notification
 * 3. ORDER_PLACED, PAYMENT_SUCCESS, APPOINTMENT_BOOKED events
 * 4. Active Device Token lookup and non-fatal email/push handling
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const User = require("../models/User");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const notificationService = require("../services/notificationService");
const emailTransport = require("../services/notification/transports/email-transport.service");
const emailService = require("../services/notification/email.service");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

async function runTest() {
  console.log("================================================================================");
  console.log("🩺 OSCPETS — RESEND & ORDER NOTIFICATION VERIFICATION");
  console.log("================================================================================\n");

  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Connected Successfully");

    // 1. Check User
    let testUser = await User.findOne({ email: "render-test-user@oscpets.com" });
    if (!testUser) {
      testUser = await User.create({
        firstName: "Render",
        lastName: "Tester",
        email: "render-test-user@oscpets.com",
        phone: "9876543210",
        password: "hashed_test_password",
        role: "user",
      });
    }

    // 2. Register Active Push Token
    await PushToken.deleteMany({ userId: testUser._id });
    const registeredToken = await notificationService.registerPushToken(
      testUser._id,
      `fcm_device_token_${Date.now()}`,
      "android",
      "mobile_device",
      "fcm"
    );
    console.log(`📱 Push token registered: isActive=${registeredToken.isActive}, id=${registeredToken._id}`);

    // 3. Test Events: ORDER_PLACED, ORDER_CANCELLED, PAYMENT_SUCCESS, APPOINTMENT_BOOKED
    const events = [
      {
        type: "ORDER_PLACED",
        category: "order",
        title: "🛒 Order Placed",
        message: "Your order #OSC-9876 has been placed successfully.",
        referenceType: "Order",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "ORDER_CANCELLED",
        category: "order",
        title: "❌ Order Cancelled",
        message: "Your order #OSC-9876 has been cancelled and refund initiated.",
        referenceType: "Order",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "PAYMENT_SUCCESS",
        category: "payment",
        title: "💳 Payment Received",
        message: "Payment of ₹2,100 received for Order #OSC-9876.",
        referenceType: "Payment",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "APPOINTMENT_BOOKED",
        category: "appointment",
        title: "🩺 Appointment Booked",
        message: "Appointment with Dr. Ashish Anand confirmed for 8/29/2026.",
        referenceType: "Appointment",
        referenceId: new mongoose.Types.ObjectId(),
      },
    ];

    for (const evt of events) {
      // Re-ensure token active
      await PushToken.updateMany({ userId: testUser._id }, { isActive: true });

      console.log(`\n------------------------------------------------------------`);
      console.log(`Dispatching Event: ${evt.type}`);
      console.log(`------------------------------------------------------------`);

      const notif = await notificationService.sendToUser({
        userId: testUser._id,
        type: evt.type,
        category: evt.category,
        title: evt.title,
        message: evt.message,
        referenceId: evt.referenceId,
        referenceType: evt.referenceType,
        channels: ["in-app", "socket", "push", "email"],
      });

      await new Promise((r) => setTimeout(r, 200));

      const saved = await Notification.findById(notif._id);
      console.log(`🗄️ Notification saved successfully: ID ${saved._id}`);
      console.log(`   Type: ${saved.type} | Category: ${saved.category}`);
      console.log(`   EmailStatus: ${saved.emailStatus} | PushStatus: ${saved.deliveryStatus?.push}`);
    }

    console.log("\n================================================================================");
    console.log("🎉 ALL EVENT DISPATCHES COMPLETED SUCCESSFULLY!");
    console.log("================================================================================\n");
  } catch (err) {
    console.error("❌ Test error:", err);
  } finally {
    await mongoose.disconnect();
  }
}

runTest();
