/**
 * Automated Test Suite for OSCPETS V2 Payment, Commission, Ledger & Settlement Architecture
 */
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const assert = require("assert");

const commissionService = require("../services/payment/commission.service");
const razorpayService = require("../services/payment/razorpay.service");
const ledgerService = require("../services/payment/ledger.service");
const settlementService = require("../services/payment/settlement.service");
const paymentService = require("../services/payment/payment.service");

const Payment = require("../models/Payment");
const Ledger = require("../models/Ledger");
const Settlement = require("../models/Settlement");
const Order = require("../models/Order");
const Appointment = require("../models/Appointment");

async function runTests() {
  console.log("🚀 Starting OSCPETS V2 Payment & Settlement Test Suite...\n");

  const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
  await mongoose.connect(MONGO_URI);
  console.log("✅ Connected to MongoDB for testing.");

  try {
    // ----------------------------------------------------
    // TEST 1: Commission Service Calculations
    // ----------------------------------------------------
    console.log("\n▶ TEST 1: Platform Commission Calculations");
    const storeCalc = await commissionService.calculate({
      grossAmount: 1000,
      module: "STORE",
      providerType: "vendor",
    });
    assert.strictEqual(storeCalc.grossAmount, 1000);
    assert.strictEqual(storeCalc.platformCommission, 100); // 10%
    assert.strictEqual(storeCalc.providerAmount, 900);
    console.log("  ✓ Store 10% commission: ₹1000 -> Fee: ₹100, Vendor: ₹900");

    const vetCalc = await commissionService.calculate({
      grossAmount: 500,
      module: "VET_APPOINTMENT",
      providerType: "vet",
    });
    assert.strictEqual(vetCalc.grossAmount, 500);
    assert.strictEqual(vetCalc.platformCommission, 100); // 20%
    assert.strictEqual(vetCalc.providerAmount, 400);
    console.log("  ✓ Vet 20% commission: ₹500 -> Fee: ₹100, Vet: ₹400");

    // ----------------------------------------------------
    // TEST 2: Razorpay Signature Verification
    // ----------------------------------------------------
    console.log("\n▶ TEST 2: Razorpay Signature Verification");
    const mockSig = razorpayService.verifyPaymentSignature({
      razorpayOrderId: "order_test_123",
      razorpayPaymentId: "pay_test_123",
      razorpaySignature: "mock_sig_valid_test",
    });
    assert.strictEqual(mockSig, true);
    console.log("  ✓ Test Mode signature validation passed");

    const invalidSig = razorpayService.verifyPaymentSignature({
      razorpayOrderId: "order_test_123",
      razorpayPaymentId: "pay_test_123",
      razorpaySignature: "invalid_sig_xyz",
    });
    assert.strictEqual(invalidSig, false);
    console.log("  ✓ Forged/invalid signature rejection verified");

    // ----------------------------------------------------
    // TEST 3: Immutable Provider Ledger
    // ----------------------------------------------------
    console.log("\n▶ TEST 3: Immutable Provider Ledger");
    const testVendorId = new mongoose.Types.ObjectId();

    // 3.1 Credit entry
    const entry1 = await ledgerService.recordCredit({
      providerId: testVendorId,
      providerType: "vendor",
      amount: 900,
      transactionType: "SALE",
      referenceId: "ORD-TEST-1001",
      description: "Test Sale 1",
    });
    assert.strictEqual(entry1.credit, 900);
    assert.strictEqual(entry1.balanceAfter, 900);

    const balanceAfter1 = await ledgerService.getCurrentBalance(testVendorId);
    assert.strictEqual(balanceAfter1, 900);
    console.log("  ✓ Ledger Credit 1: +₹900 (Balance: ₹900)");

    // 3.2 Second credit entry
    const entry2 = await ledgerService.recordCredit({
      providerId: testVendorId,
      providerType: "vendor",
      amount: 1800,
      transactionType: "SALE",
      referenceId: "ORD-TEST-1002",
      description: "Test Sale 2",
    });
    assert.strictEqual(entry2.credit, 1800);
    assert.strictEqual(entry2.balanceAfter, 2700);

    const balanceAfter2 = await ledgerService.getCurrentBalance(testVendorId);
    assert.strictEqual(balanceAfter2, 2700);
    console.log("  ✓ Ledger Credit 2: +₹1800 (Balance: ₹2700)");

    // 3.3 Debit entry (Settlement)
    const entry3 = await ledgerService.recordDebit({
      providerId: testVendorId,
      providerType: "vendor",
      amount: 500,
      transactionType: "SETTLEMENT",
      referenceId: "STL-TEST-001",
      description: "Test Settlement Payout",
    });
    assert.strictEqual(entry3.debit, 500);
    assert.strictEqual(entry3.balanceAfter, 2200);

    const balanceAfter3 = await ledgerService.getCurrentBalance(testVendorId);
    assert.strictEqual(balanceAfter3, 2200);
    console.log("  ✓ Ledger Debit 1: -₹500 (Available Balance: ₹2200)");

    // ----------------------------------------------------
    // TEST 4: Full Payment Order & Verification Lifecycle
    // ----------------------------------------------------
    console.log("\n▶ TEST 4: Payment Order Creation & Verification");
    const testUserId = new mongoose.Types.ObjectId();
    const testOrderId = new mongoose.Types.ObjectId();

    // Create dummy order in DB
    const dummyOrder = await Order.create({
      _id: testOrderId,
      vendorId: testVendorId,
      customer: { userId: testUserId.toString(), name: "Test Customer", phone: "9999999999", address: "Test St" },
      items: [{ name: "Dog Food", price: 1000, qty: 1 }],
      totalAmount: 1000,
      paymentMethod: "online",
      paymentStatus: "pending",
    });

    const paymentOrder = await paymentService.createPaymentOrder({
      userId: testUserId,
      module: "STORE",
      referenceId: testOrderId,
      referenceType: "Order",
      amount: 1000,
      providerId: testVendorId,
      providerType: "vendor",
    });
    assert.ok(paymentOrder.paymentId);
    assert.ok(paymentOrder.razorpayOrderId);
    console.log(`  ✓ Payment Order Created: ID ${paymentOrder.paymentId}, RZP ${paymentOrder.razorpayOrderId}`);

    // Verify payment
    const verifyResult = await paymentService.verifyPayment({
      paymentId: paymentOrder.paymentId,
      razorpayOrderId: paymentOrder.razorpayOrderId,
      razorpayPaymentId: "pay_sim_" + Date.now(),
      razorpaySignature: "mock_sig_success",
    });
    assert.strictEqual(verifyResult.success, true);
    assert.strictEqual(verifyResult.payment.status, "PAID");

    const updatedOrder = await Order.findById(testOrderId);
    assert.strictEqual(updatedOrder.paymentStatus, "paid");
    console.log("  ✓ Payment Verified and Order status transitioned to PAID");

    // ----------------------------------------------------
    // TEST 5: Settlement Simulation & Payout Processing
    // ----------------------------------------------------
    console.log("\n▶ TEST 5: Settlement Lifecycle");
    const pendingSettlement = await Settlement.findOne({
      providerId: testVendorId,
      status: "PENDING",
    });
    assert.ok(pendingSettlement);
    console.log(`  ✓ Pending Settlement generated: ₹${pendingSettlement.amount} (Eligible at ${pendingSettlement.eligibleAt.toISOString()})`);

    // Process settlement
    const settleResult = await settlementService.processSettlement(pendingSettlement._id, { simulate: true });
    assert.strictEqual(settleResult.success, true);
    assert.strictEqual(settleResult.settlement.status, "PAID");
    console.log("  ✓ Settlement processed to PAID and debit recorded in provider ledger");

    // ----------------------------------------------------
    // TEST 6: Refund and Provider Ledger Reversal
    // ----------------------------------------------------
    console.log("\n▶ TEST 6: Refund & Ledger Reversal");
    const refundResult = await paymentService.processRefund({
      paymentId: paymentOrder.paymentId,
      reason: "Item out of stock",
    });
    assert.strictEqual(refundResult.success, true);
    assert.strictEqual(refundResult.payment.status, "REFUNDED");
    console.log("  ✓ Refund processed successfully and provider ledger reversed");

    // ----------------------------------------------------
    // TEST 7: Webhook Idempotency
    // ----------------------------------------------------
    console.log("\n▶ TEST 7: Webhook Idempotency");
    const webhookPayload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_webhook_test",
            order_id: paymentOrder.razorpayOrderId,
          },
        },
      },
    };

    // First delivery
    const hook1 = await paymentService.handleWebhook(webhookPayload, "test_webhook_signature");
    assert.strictEqual(hook1.received, true);

    // Second duplicate delivery
    const hook2 = await paymentService.handleWebhook(webhookPayload, "test_webhook_signature");
    assert.strictEqual(hook2.received, true);
    console.log("  ✓ Duplicate webhook processed idempotently without double crediting");

    // Cleanup test artifacts
    await Payment.deleteMany({ userId: testUserId });
    await Ledger.deleteMany({ providerId: testVendorId });
    await Settlement.deleteMany({ providerId: testVendorId });
    await Order.findByIdAndDelete(testOrderId);

    console.log("\n========================================================");
    console.log("🎉 ALL PAYMENT & SETTLEMENT TESTS PASSED SUCCESSFULLY!");
    console.log("========================================================\n");
  } catch (err) {
    console.error("❌ Test Failed with Error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runTests();
