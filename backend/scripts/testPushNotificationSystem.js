/**
 * OSCPETS V2 — Firebase Push Notification & Multi-Channel Test Suite
 * Validates device token registration, event templates, multi-channel dispatch, preference filtering, and token deactivation.
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const notificationService = require("../services/notification/notification.service");
const { NOTIFICATION_EVENTS, NOTIFICATION_CATEGORIES } = require("../services/notification/notification-events");
const { formatNotification } = require("../services/notification/notification-templates");
const { deactivateTokens } = require("../services/notification/firebase.service");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const User = require("../models/User");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

const runTests = async () => {
  console.log("🚀 Starting OSCPETS V2 Firebase Push Notification Test Suite...\n");

  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB for testing.\n");

    // Clean up test data
    await User.deleteMany({ email: /testnotif_.*@oscpets\.com/ });
    await Notification.deleteMany({ "metadata.testRun": "push_suite" });
    await PushToken.deleteMany({ deviceId: /test_device_.*/ });

    // ----------------------------------------------------
    // TEST 1: Notification Templates Formatting
    // ----------------------------------------------------
    console.log("▶ TEST 1: Centralized Notification Templates");
    const orderTmpl = formatNotification(NOTIFICATION_EVENTS.ORDER_PLACED, { orderNumber: "ORD-9999" });
    console.log(`  ✓ Order Placed: "${orderTmpl.title}" -> "${orderTmpl.message}"`);
    if (!orderTmpl.title.includes("Order Placed")) throw new Error("Order template title mismatch");

    const paymentTmpl = formatNotification(NOTIFICATION_EVENTS.PAYMENT_SUCCESS, { amount: 1500 });
    console.log(`  ✓ Payment Success: "${paymentTmpl.title}" -> "${paymentTmpl.message}"`);
    if (!paymentTmpl.message.includes("1500")) throw new Error("Payment template amount mismatch");

    const vetTmpl = formatNotification(NOTIFICATION_EVENTS.APPOINTMENT_CONFIRMED, { vetName: "Sharma", date: "2026-09-01", time: "11:00" });
    console.log(`  ✓ Vet Confirmed: "${vetTmpl.title}" -> "${vetTmpl.message}"`);
    if (!vetTmpl.message.includes("Dr. Sharma")) throw new Error("Vet appointment template mismatch");

    const delTmpl = formatNotification(NOTIFICATION_EVENTS.DELIVERY_ASSIGNED, { orderNumber: "ORD-1234", pickupAddress: "Connaught Place" });
    console.log(`  ✓ Delivery Assigned: "${delTmpl.title}" -> "${delTmpl.message}"\n`);

    // ----------------------------------------------------
    // TEST 2: Device Token Registration & Multi-Device Support
    // ----------------------------------------------------
    console.log("▶ TEST 2: Device Token Registration (Web, Android, iOS)");
    const testUser = await User.create({
      firstName: "Alex",
      lastName: "PushTester",
      email: `testnotif_${Date.now()}@oscpets.com`,
      phone: "9876543210",
      password: "HashedPassword123",
      role: "user",
    });

    const webToken = await notificationService.registerDeviceToken(testUser._id, {
      token: "fcm_web_token_sample_test_string_1234567890",
      platform: "web",
      provider: "fcm",
      deviceId: "test_device_chrome",
    });
    console.log(`  ✓ Registered Web Token: Platform=${webToken.platform}, Device=${webToken.deviceId}`);

    const mobileToken = await notificationService.registerDeviceToken(testUser._id, {
      token: "fcm_android_token_sample_test_string_9876543210",
      platform: "android",
      provider: "fcm",
      deviceId: "test_device_pixel8",
    });
    console.log(`  ✓ Registered Mobile Token: Platform=${mobileToken.platform}, Device=${mobileToken.deviceId}`);

    const userTokens = await PushToken.find({ userId: testUser._id, isActive: true });
    if (userTokens.length !== 2) throw new Error(`Expected 2 active tokens, found ${userTokens.length}`);
    console.log(`  ✓ Multi-device token management verified: User has ${userTokens.length} active tokens.\n`);

    // ----------------------------------------------------
    // TEST 3: Multi-Channel Notification Dispatch
    // ----------------------------------------------------
    console.log("▶ TEST 3: Multi-Channel Notification Dispatch (MongoDB + FCM)");
    const notif = await notificationService.sendToUser({
      userId: testUser._id,
      type: NOTIFICATION_EVENTS.ORDER_CONFIRMED,
      data: {
        orderNumber: "ORD-5555",
        testRun: "push_suite",
      },
    });

    if (!notif || !notif._id) throw new Error("Notification was not persisted in MongoDB");
    console.log(`  ✓ Notification Doc Created: ID=${notif._id}, Title="${notif.title}", isRead=${notif.isRead}`);

    const unreadCount = await notificationService.getUnreadCount(testUser._id);
    if (unreadCount !== 1) throw new Error(`Expected unreadCount=1, got ${unreadCount}`);
    console.log(`  ✓ Unread count verified: ${unreadCount}\n`);

    // ----------------------------------------------------
    // TEST 4: Read / Mark All Read Lifecycle
    // ----------------------------------------------------
    console.log("▶ TEST 4: Notification Read & Pagination Lifecycle");
    await notificationService.markAsRead(notif._id, testUser._id);
    const unreadAfter = await notificationService.getUnreadCount(testUser._id);
    if (unreadAfter !== 0) throw new Error(`Expected unreadCount=0 after markAsRead, got ${unreadAfter}`);
    console.log(`  ✓ Mark as read verified: unreadCount is now ${unreadAfter}`);

    const history = await notificationService.getUserNotifications(testUser._id, { page: 1, limit: 10 });
    console.log(`  ✓ Notification history retrieved: ${history.total} total item(s).\n`);

    // ----------------------------------------------------
    // TEST 5: Dead / Invalid Token Deactivation
    // ----------------------------------------------------
    console.log("▶ TEST 5: Automatic Token Deactivation on FCM Error");
    const deadTokenString = "fcm_dead_token_sample_12345";
    await PushToken.create({
      userId: testUser._id,
      token: deadTokenString,
      platform: "android",
      deviceId: "test_device_old",
      isActive: true,
    });

    await deactivateTokens([deadTokenString]);
    const deactivatedDoc = await PushToken.findOne({ token: deadTokenString });
    if (deactivatedDoc.isActive !== false) throw new Error("Token was not deactivated");
    console.log(`  ✓ Dead token successfully flagged as isActive=false.\n`);

    // ----------------------------------------------------
    // TEST 6: User Preferences Category Opt-Out
    // ----------------------------------------------------
    console.log("▶ TEST 6: User Preferences Category Filtering");
    await User.findByIdAndUpdate(testUser._id, {
      notificationPreferences: {
        adoptionNotifications: false, // User muted adoption
      },
    });

    const mutedNotif = await notificationService.sendToUser({
      userId: testUser._id,
      type: NOTIFICATION_EVENTS.ADOPTION_REQUEST_RECEIVED,
      data: {
        petName: "Luna",
        testRun: "push_suite",
      },
    });

    if (mutedNotif !== null) throw new Error("Muted notification was unexpectedly sent");
    console.log(`  ✓ Muted notification correctly suppressed according to user preferences.\n`);

    console.log("========================================================");
    console.log("🎉 ALL FIREBASE PUSH NOTIFICATION TESTS PASSED!");
    console.log("========================================================\n");

    // Clean up test data
    await User.deleteMany({ email: /testnotif_.*@oscpets\.com/ });
    await Notification.deleteMany({ "metadata.testRun": "push_suite" });
    await PushToken.deleteMany({ deviceId: /test_device_.*/ });

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌ Test Suite Error:", err);
    await mongoose.disconnect();
    process.exit(1);
  }
};

runTests();
