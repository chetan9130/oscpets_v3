/**
 * Verification Script for Recipient Resolution & Notification Fixes
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const User = require("../models/User");
const Vet = require("../models/Vet");
const Vendor = require("../models/Vendor");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const notificationService = require("../services/notificationService");
const { initNotificationSocket } = require("../sockets/notificationSocket");
const { checkUpcomingAppointments } = require("../jobs/notificationJobs");

async function runTest() {
  console.log("=================================================");
  console.log("  TESTING RECIPIENT RESOLUTION & WARNING FIXES   ");
  console.log("=================================================");

  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB.");

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: "*" } });
  initNotificationSocket(io);

  // Capture console warnings to verify zero warnings are emitted
  const warningsEmitted = [];
  const originalWarn = console.warn;
  console.warn = (...args) => {
    warningsEmitted.push(args.join(" "));
    originalWarn(...args);
  };

  const testEmail = `test.user.recipient.${Date.now()}@oscpets.test`;
  const user = await User.create({
    firstName: "TestRecipient",
    lastName: "User",
    email: testEmail,
    phone: `9898000${Math.floor(Math.random() * 899 + 100)}`,
    password: "hashed_password",
    role: "user",
  });

  const vetUser = await User.create({
    firstName: "Dr. Test",
    lastName: "Vet",
    email: `vet.${Date.now()}@oscpets.test`,
    phone: `9898111${Math.floor(Math.random() * 899 + 100)}`,
    password: "hashed_password",
    role: "vet",
  });

  const vet = await Vet.create({
    name: "Dr. Test Vet",
    email: vetUser.email,
    mobile: vetUser.phone,
    experience: 5,
    fee: 500,
    idProof: "proof",
    license: "lic",
    photo: "photo",
    status: "active",
  });

  console.log(` Created User (${user._id}) and Vet (${vet._id} / User: ${vetUser._id})`);

  try {
    // 1. Test standard user notification
    console.log("\n[TEST 1] Send notification to valid user ID");
    const notif1 = await notificationService.sendToUser({
      userId: user._id,
      type: "ORDER_PLACED",
      category: "order",
      title: "Order Test 🛒",
      message: "Order placed successfully.",
    });
    if (!notif1 || notif1.recipient.toString() !== user._id.toString()) {
      throw new Error("Test 1 Failed: Notification recipient mismatch");
    }
    console.log("  TEST 1 PASSED: Notification saved in MongoDB for User:", notif1.recipient);

    // 2. Test sending notification using Vet entity ID (Resolves to vet's User account)
    console.log("\n[TEST 2] Send notification using Vet entity ID");
    const notif2 = await notificationService.sendNotification({
      recipient: vet._id, // Passing Vet model _id
      recipientRole: "vet",
      type: "MEETING_REMINDER",
      category: "consultation",
      title: "Consultation Alert 🩺",
      message: "Upcoming meeting with patient.",
    });
    if (!notif2 || notif2.recipient.toString() !== vetUser._id.toString()) {
      throw new Error("Test 2 Failed: Vet entity ID was not resolved to vet's User account!");
    }
    console.log("  TEST 2 PASSED: Vet entity ID successfully resolved to User _id:", notif2.recipient);

    // 3. Test null / undefined recipient (Must return null safely without throwing)
    console.log("\n[TEST 3] Missing or undefined recipient");
    const notif3 = await notificationService.sendNotification({
      recipient: null,
      title: "Missing recipient test",
      message: "This should return null safely.",
    });
    if (notif3 !== null) {
      throw new Error("Test 3 Failed: Expected null return for null recipient");
    }
    console.log("  TEST 3 PASSED: Null recipient returned null safely without crashing.");

    // 4. Test appointment reminder background job with existing database records
    console.log("\n[TEST 4] Execute checkUpcomingAppointments() background job");
    await checkUpcomingAppointments();
    console.log("  TEST 4 PASSED: Background appointment reminder job completed smoothly.");

    // 5. Verify no recipient warnings were triggered
    const recipientWarnings = warningsEmitted.filter(
      (w) => w.includes("No recipient provided") || w.includes("not found")
    );
    if (recipientWarnings.length > 0) {
      throw new Error(`Test 5 Failed: Recipient warnings were still emitted: ${JSON.stringify(recipientWarnings)}`);
    }
    console.log("  TEST 5 PASSED: ZERO recipient warnings emitted.");

    console.log("\n=================================================");
    console.log("   ALL RECIPIENT RESOLUTION TESTS PASSED 100%    ");
    console.log("=================================================\n");
  } finally {
    console.warn = originalWarn;
    server.close();
    await Notification.deleteMany({ recipient: { $in: [user._id, vetUser._id] } });
    await PushToken.deleteMany({ userId: { $in: [user._id, vetUser._id] } });
    await Vet.deleteOne({ _id: vet._id });
    await User.deleteMany({ _id: { $in: [user._id, vetUser._id] } });
    await mongoose.disconnect();
  }
}

runTest().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
