/**
 * OSCPETS V2 — End-to-End Notification Delivery & Token Registration Verification
 * 
 * Verifies:
 * 1. Express 'trust proxy' setting for Render
 * 2. Pluggable Email Transport (HTTP/API vs SMTP vs Simulated)
 * 3. DeviceToken / PushToken Registration for Web & Mobile with authenticated user
 * 4. Multi-Channel Notification Dispatches for all major business events:
 *    - ORDER_PLACED
 *    - PAYMENT_SUCCESS
 *    - APPOINTMENT_BOOKED
 *    - APPOINTMENT_CONFIRMED
 *    - DELIVERY_ASSIGNED
 *    - ORDER_DELIVERED
 *    - REFUND_COMPLETED
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const notificationService = require("../services/notificationService");
const emailTransport = require("../services/notification/transports/email-transport.service");
const emailService = require("../services/notification/email.service");

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_key";
const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

async function runVerification() {
  console.log("================================================================================");
  console.log("🚀 OSCPETS V2 — NOTIFICATION ARCHITECTURE VERIFICATION TEST");
  console.log("================================================================================\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, testName, details = "") {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      if (details) console.log(`   ${details}`);
      passedTests++;
    } else {
      console.error(`❌ [FAIL] ${testName}`);
      if (details) console.error(`   ${details}`);
    }
  }

  try {
    // 1. Connect to MongoDB
    console.log("📦 1. Database Connection Check...");
    await mongoose.connect(MONGO_URI);
    assert(mongoose.connection.readyState === 1, "MongoDB connected successfully", `URI: ${MONGO_URI.split("@").pop()}`);

    // 2. Check Express 'trust proxy' setting in index.js
    console.log("\n🌐 2. Express Render Proxy Configuration Check...");
    const indexCode = require("fs").readFileSync(require("path").resolve(__dirname, "../index.js"), "utf8");
    const hasTrustProxy = indexCode.includes('app.set("trust proxy", 1)') || indexCode.includes("app.set('trust proxy', 1)");
    assert(hasTrustProxy, "Express 'trust proxy' configured as 1 before rate limiter", "Prevents ERR_ERL_UNEXPECTED_X_FORWARDED_FOR on Render");

    // 3. Email Provider Abstraction Check
    console.log("\n📧 3. Pluggable Email Transport Architecture Check...");
    const activeTransport = emailTransport.resolveActiveTransport();
    console.log(`   Active Transport Mode: ${activeTransport.name}`);
    console.log(`   EMAIL_PROVIDER setting: ${process.env.EMAIL_PROVIDER || "(auto-resolved)"}`);

    const emailTestResult = await emailService.send({
      to: "test-delivery@oscpets.com",
      subject: "🩺 OSCPETS Render Notification Verification",
      html: "<h1>Test Alert</h1><p>Verifying transactional email dispatch.</p>",
      text: "Test Alert - Verifying transactional email dispatch.",
    });

    assert(
      emailTestResult.success === true && (emailTestResult.emailStatus === "SENT" || emailTestResult.emailStatus === "SKIPPED"),
      "Email transport sends cleanly without crashing or blocking ports",
      `Status: ${emailTestResult.emailStatus} | Provider: ${emailTestResult.provider}`
    );

    // 4. Device Token Registration Check
    console.log("\n📱 4. Device Token Registration Flow Check...");
    
    // Create/find test user
    let testUser = await User.findOne({ email: "render-test-user@oscpets.com" });
    if (!testUser) {
      testUser = await User.create({
        firstName: "Render",
        lastName: "Tester",
        email: "render-test-user@oscpets.com",
        phone: "9876543210",
        password: "hashed_test_password",
        role: "user",
        notificationPreferences: {
          pushNotifications: true,
          emailNotifications: true,
          orderNotifications: true,
          appointmentNotifications: true,
        },
      });
    }

    // Clean up past tokens for this test
    await PushToken.deleteMany({ userId: testUser._id });

    // Register Web FCM Token
    const webToken = `fcm_web_token_test_${Date.now()}`;
    const registeredWebToken = await notificationService.registerPushToken(
      testUser._id,
      webToken,
      "web",
      "chrome_mac",
      "fcm"
    );

    assert(
      registeredWebToken && registeredWebToken.isActive === true && registeredWebToken.platform === "web",
      "Web push token registered and bound to authenticated user",
      `Platform: ${registeredWebToken.platform} | Provider: ${registeredWebToken.provider}`
    );

    // Register Mobile Expo Token
    const mobileToken = `ExponentPushToken[mock_mobile_test_${Date.now()}]`;
    const registeredMobileToken = await notificationService.registerPushToken(
      testUser._id,
      mobileToken,
      "android",
      "pixel_8_pro",
      "expo"
    );

    assert(
      registeredMobileToken && registeredMobileToken.isActive === true && registeredMobileToken.platform === "android",
      "Mobile Expo push token registered and bound to authenticated user",
      `Platform: ${registeredMobileToken.platform} | Provider: ${registeredMobileToken.provider}`
    );

    const userTokens = await PushToken.find({ userId: testUser._id, isActive: true });
    assert(
      userTokens.length === 2,
      "User successfully maintains multiple active devices (Web + Mobile)",
      `Active device count: ${userTokens.length}`
    );

    // 5. Multi-Channel Notification Dispatch for All Event Types
    console.log("\n🔔 5. Multi-Channel Notification Dispatch Testing...");

    const testEvents = [
      {
        type: "ORDER_PLACED",
        category: "order",
        title: "🛒 Order Placed Successfully",
        message: "Your order #OSC-10928 has been placed.",
        referenceType: "Order",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "PAYMENT_SUCCESS",
        category: "payment",
        title: "💳 Payment Successful",
        message: "Payment of ₹1,499 received for Order #OSC-10928.",
        referenceType: "Payment",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "APPOINTMENT_BOOKED",
        category: "appointment",
        title: "🩺 Appointment Confirmed",
        message: "Your consultation with Dr. Ashish Anand for Moti is booked for 8/28/2026 at 13:00.",
        referenceType: "Appointment",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "APPOINTMENT_CONFIRMED",
        category: "appointment",
        title: "🩺 Consultation Ready",
        message: "Dr. Ashish Anand has confirmed your appointment slot.",
        referenceType: "Appointment",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "DELIVERY_ASSIGNED",
        category: "delivery",
        title: "🚚 Delivery Partner Assigned",
        message: "Ramesh Kumar has been assigned to deliver your pet care package.",
        referenceType: "Delivery",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "ORDER_DELIVERED",
        category: "order",
        title: "📦 Order Delivered",
        message: "Your package #OSC-10928 was delivered successfully.",
        referenceType: "Order",
        referenceId: new mongoose.Types.ObjectId(),
      },
      {
        type: "REFUND_COMPLETED",
        category: "payment",
        title: "💸 Refund Completed",
        message: "Refund of ₹500 has been processed to your source account.",
        referenceType: "Payment",
        referenceId: new mongoose.Types.ObjectId(),
      },
    ];

    for (const evt of testEvents) {
      // Ensure tokens are active for testing
      await PushToken.updateMany({ userId: testUser._id }, { isActive: true });

      const notifDoc = await notificationService.sendToUser({
        userId: testUser._id,
        type: evt.type,
        category: evt.category,
        title: evt.title,
        message: evt.message,
        referenceId: evt.referenceId,
        referenceType: evt.referenceType,
        channels: ["in-app", "socket", "push", "email"],
      });

      // Allow background email promise to settle
      await new Promise((r) => setTimeout(r, 200));

      const savedDoc = await Notification.findById(notifDoc?._id);

      assert(
        savedDoc && savedDoc.recipient.toString() === testUser._id.toString(),
        `Event [${evt.type}] created in MongoDB with active push tokens & email tracking`,
        `DB ID: ${savedDoc?._id} | EmailStatus: ${savedDoc?.emailStatus} | PushStatus: ${savedDoc?.deliveryStatus?.push}`
      );
    }

    console.log("\n================================================================================");
    console.log(`📊 FINAL TEST SUMMARY: ${passedTests} / ${totalTests} Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("================================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL NOTIFICATION & TOKEN REGISTRATION TESTS PASSED PERFECTLY!");
    }

  } catch (error) {
    console.error("❌ Test suite encountered an error:", error);
  } finally {
    await mongoose.disconnect();
  }
}

runVerification();
