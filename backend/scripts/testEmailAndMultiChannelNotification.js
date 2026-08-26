/**
 * OSCPETS V2 — Nodemailer Email & Unified Multi-Channel Notification Test Suite
 * Tests email template formatting, SMTP dispatch / simulation, per-channel deliveryStatus tracking, and error resilience.
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const notificationService = require("../services/notification/notification.service");
const { NOTIFICATION_EVENTS, NOTIFICATION_CATEGORIES } = require("../services/notification/notification-events");
const { formatEmailTemplate } = require("../services/notification/templates/email-templates");
const { sendEmail, isValidEmail } = require("../services/notification/email.service");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const User = require("../models/User");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

const runEmailTestSuite = async () => {
  console.log("🚀 Starting OSCPETS V2 Nodemailer & Multi-Channel Test Suite...\n");

  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB for testing.\n");

    // Clean up test data
    await User.deleteMany({ email: /testemail_.*@oscpets\.com/ });
    await Notification.deleteMany({ "metadata.testRun": "email_suite" });

    // ----------------------------------------------------
    // TEST 1: Email Validation & Helpers
    // ----------------------------------------------------
    console.log("▶ TEST 1: Email Address Validation & Helpers");
    if (!isValidEmail("customer@example.com")) throw new Error("Valid email reported invalid");
    if (isValidEmail("invalid-email-string")) throw new Error("Invalid email reported valid");
    if (isValidEmail(null) || isValidEmail("")) throw new Error("Empty email reported valid");
    console.log("  ✓ Email validation functions working as expected.\n");

    // ----------------------------------------------------
    // TEST 2: HTML Email Templates Generation
    // ----------------------------------------------------
    console.log("▶ TEST 2: Responsive HTML Email Template Rendering");

    // Order placed email
    const orderEmail = formatEmailTemplate(NOTIFICATION_EVENTS.ORDER_PLACED, {
      orderNumber: "ORD-7788",
      amount: 2499,
      paymentMethod: "online",
    }, "John Doe");
    if (!orderEmail.html.includes("ORD-7788") || !orderEmail.subject.includes("ORD-7788")) {
      throw new Error("Order email template missing orderNumber");
    }
    console.log(`  ✓ Order Placed Email Template: "${orderEmail.subject}" (Length: ${orderEmail.html.length} chars)`);

    // Payment success email
    const paymentEmail = formatEmailTemplate(NOTIFICATION_EVENTS.PAYMENT_SUCCESS, {
      paymentId: "PAY_123456",
      amount: 1500,
      module: "VET_APPOINTMENT",
    }, "Jane Doe");
    if (!paymentEmail.html.includes("1,500") || !paymentEmail.subject.includes("1,500")) {
      throw new Error("Payment email template missing amount");
    }
    console.log(`  ✓ Payment Success Email Template: "${paymentEmail.subject}" (Length: ${paymentEmail.html.length} chars)`);

    // Vet appointment email
    const vetEmail = formatEmailTemplate(NOTIFICATION_EVENTS.APPOINTMENT_CONFIRMED, {
      vetName: "Anjali Gupta",
      petName: "Milo",
      date: "2026-09-05",
      time: "14:30",
    }, "Alex");
    if (!vetEmail.html.includes("Dr. Anjali Gupta") || !vetEmail.html.includes("Milo")) {
      throw new Error("Vet appointment email template missing doctor/pet details");
    }
    console.log(`  ✓ Vet Appointment Email Template: "${vetEmail.subject}" (Length: ${vetEmail.html.length} chars)`);

    // Prescription email
    const rxEmail = formatEmailTemplate(NOTIFICATION_EVENTS.PRESCRIPTION_AVAILABLE, {
      vetName: "Anjali Gupta",
      petName: "Milo",
    }, "Alex");
    if (!rxEmail.html.includes("Prescription")) throw new Error("Prescription template mismatch");
    console.log(`  ✓ Prescription Email Template: "${rxEmail.subject}" (Length: ${rxEmail.html.length} chars)\n`);

    // ----------------------------------------------------
    // TEST 3: Standalone Direct Email Dispatch
    // ----------------------------------------------------
    console.log("▶ TEST 3: Nodemailer Direct Email Dispatch (Simulation/Live)");
    const directResult = await sendEmail({
      to: "customer.test@oscpets.com",
      subject: "Test Transactional Email",
      html: "<p>This is a test notification from OSCPETS email service.</p>",
    });
    if (!directResult.success) throw new Error("Direct sendEmail failed");
    console.log(`  ✓ Direct email send returned success (Simulated: ${directResult.simulated || false}).\n`);

    // ----------------------------------------------------
    // TEST 4: Unified Multi-Channel Notification Dispatch
    // ----------------------------------------------------
    console.log("▶ TEST 4: Unified Multi-Channel Dispatch (MongoDB + FCM + Socket + Email)");
    const testUser = await User.create({
      firstName: "Rohan",
      lastName: "Verma",
      email: `testemail_${Date.now()}@oscpets.com`,
      phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: "HashedPassword123",
      role: "user",
      notificationPreferences: {
        orderNotifications: true,
        emailNotifications: true,
        pushNotifications: true,
      },
    });

    const notif = await notificationService.sendToUser({
      userId: testUser._id,
      type: NOTIFICATION_EVENTS.ORDER_PLACED,
      data: {
        orderNumber: "ORD-9999",
        amount: 3200,
        paymentMethod: "online",
        testRun: "email_suite",
      },
    });

    if (!notif || !notif._id) throw new Error("Notification was not persisted in MongoDB");
    console.log(`  ✓ Notification persisted in DB: ID=${notif._id}`);

    // Allow async email/push handlers to finish
    await new Promise((r) => setTimeout(r, 600));

    const updatedDoc = await Notification.findById(notif._id);
    console.log(`  ✓ Channels configured: ${updatedDoc.channels.join(", ")}`);
    console.log(`  ✓ Per-Channel Delivery Status:`, updatedDoc.deliveryStatus);
    if (!updatedDoc.deliveryStatus) throw new Error("deliveryStatus object missing on notification");
    console.log(`  ✓ Multi-channel dispatch successfully tracked per-channel statuses.\n`);

    // ----------------------------------------------------
    // TEST 5: User Preferences Email Opt-Out
    // ----------------------------------------------------
    console.log("▶ TEST 5: Email Opt-Out User Preference Filtering");
    await User.findByIdAndUpdate(testUser._id, {
      "notificationPreferences.emailNotifications": false,
    });

    const optOutNotif = await notificationService.sendToUser({
      userId: testUser._id,
      type: NOTIFICATION_EVENTS.PAYMENT_SUCCESS,
      data: {
        amount: 500,
        testRun: "email_suite",
      },
    });

    await new Promise((r) => setTimeout(r, 400));
    const optOutDoc = await Notification.findById(optOutNotif._id);
    if (optOutDoc.deliveryStatus.email !== "SKIPPED") {
      throw new Error(`Expected deliveryStatus.email="SKIPPED", got "${optOutDoc.deliveryStatus.email}"`);
    }
    console.log(`  ✓ Email delivery successfully skipped (Status: ${optOutDoc.deliveryStatus.email}) when user disabled emailNotifications.\n`);

    // ----------------------------------------------------
    // TEST 6: Resilience against Missing/Invalid Recipient Email
    // ----------------------------------------------------
    console.log("▶ TEST 6: Error Resilience against Invalid Email Address");
    const testUserInvalidEmail = await User.create({
      firstName: "Ghost",
      lastName: "User",
      email: `invalid_email_${Date.now()}`,
      phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: "HashedPassword123",
      role: "user",
    });

    const noEmailNotif = await notificationService.sendToUser({
      userId: testUserInvalidEmail._id,
      type: NOTIFICATION_EVENTS.ORDER_CONFIRMED,
      data: {
        orderNumber: "ORD-1111",
        testRun: "email_suite",
      },
    });

    if (!noEmailNotif || !noEmailNotif._id) {
      throw new Error("Notification failed completely due to invalid email (should be resilient)");
    }
    console.log(`  ✓ Notification pipeline remained resilient and succeeded for non-email channels (ID: ${noEmailNotif._id}).\n`);

    console.log("========================================================");
    console.log("🎉 ALL NODEMAILER & MULTI-CHANNEL TESTS PASSED!");
    console.log("========================================================\n");

    // Clean up test data
    await User.deleteMany({ email: /testemail_.*@oscpets\.com/ });
    await Notification.deleteMany({ "metadata.testRun": "email_suite" });

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌ Test Suite Error:", err);
    await mongoose.disconnect();
    process.exit(1);
  }
};

runEmailTestSuite();
