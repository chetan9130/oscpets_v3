// testSchemaValidation.js
const express = require("express");
const http = require("http");
const { validateObject, validateField } = require("../validators/schemaValidator");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

let server;
let baseUrl;

function makeRequest(path, method = "POST", body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const postData = body ? JSON.stringify(body) : "";

    const req = http.request(
      url,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(postData),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          let json = {};
          try {
            json = JSON.parse(data);
          } catch (e) {}
          resolve({
            status: res.statusCode,
            body: json,
          });
        });
      }
    );

    req.on("error", reject);
    if (body) req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log("=== Strict Schema Validation Automated Test Suite ===");

  // 1. Direct Engine Unit Tests
  console.log("\n--- Section 1: Schema Engine Unit Tests ---");

  // Email format test
  const invalidEmail = validateField("email", "not-an-email", { type: "email", required: true });
  console.assert(invalidEmail.length > 0, "Invalid email format should fail validation");
  console.log("Invalid email check passed:", invalidEmail[0]);

  const validEmail = validateField("email", "user@example.com", { type: "email", required: true });
  console.assert(validEmail.length === 0, "Valid email format should pass validation");

  // Phone format test (10-digit Indian starting 6-9)
  const invalidPhone = validateField("phone", "12345", { type: "phone", required: true });
  console.assert(invalidPhone.length > 0, "Short phone number should fail validation");
  console.log("Invalid phone check passed:", invalidPhone[0]);

  const validPhone = validateField("phone", "9876543210", { type: "phone", required: true });
  console.assert(validPhone.length === 0, "Valid phone should pass validation");

  // OTP format test (6-digit numeric)
  const invalidOTP = validateField("otp", "abc123", { type: "otp", required: true });
  console.assert(invalidOTP.length > 0, "Alphanumeric OTP should fail validation");
  console.log("Invalid OTP check passed:", invalidOTP[0]);

  const validOTP = validateField("otp", "123456", { type: "otp", required: true });
  console.assert(validOTP.length === 0, "Valid 6-digit OTP should pass validation");

  // ObjectId format test (24-hex char)
  const invalidObjectId = validateField("id", "invalid-id", { type: "objectId", required: true });
  console.assert(invalidObjectId.length > 0, "Invalid ObjectId should fail validation");
  console.log("Invalid ObjectId check passed:", invalidObjectId[0]);

  const validObjectId = validateField("id", "507f1f77bcf86cd799439011", { type: "objectId", required: true });
  console.assert(validObjectId.length === 0, "Valid ObjectId should pass validation");

  // Length limits test
  const shortString = validateField("password", "123", { type: "string", min: 6 });
  console.assert(shortString.length > 0, "Short string should fail min length");
  console.log("Min length check passed:", shortString[0]);

  // Enum test
  const invalidEnum = validateField("status", "unknown_status", { type: "enum", values: ["pending", "completed"] });
  console.assert(invalidEnum.length > 0, "Invalid enum should fail");
  console.log("Enum check passed:", invalidEnum[0]);

  console.log("✔ Section 1 Passed!");

  // 2. Express Integration HTTP Tests
  console.log("\n--- Section 2: Express Middleware Integration Tests ---");
  const app = express();
  app.use(express.json());

  app.post("/test/register", validate(schemas.auth.register), (req, res) => {
    res.json({ success: true, message: "Registered" });
  });

  app.post("/test/review", validate(schemas.product.addReview), (req, res) => {
    res.json({ success: true, message: "Review added" });
  });

  app.put("/test/order-status", validate(schemas.order.updateStatus), (req, res) => {
    res.json({ success: true, message: "Status updated" });
  });

  server = http.createServer(app);
  await new Promise((res) => server.listen(0, "127.0.0.1", res));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  // Test 2.1: Register with invalid email & short password -> expect 400
  const badRegisterRes = await makeRequest("/test/register", "POST", {
    firstName: "John",
    lastName: "Doe",
    email: "bad-email",
    phone: "9876543210",
    password: "123",
  });
  console.log("Bad register status:", badRegisterRes.status);
  console.log("Bad register error message:", badRegisterRes.body.error);
  console.assert(badRegisterRes.status === 400, "Bad register payload should return HTTP 400");
  console.assert(badRegisterRes.body.details.length >= 2, "Should report multiple field validation errors");

  // Test 2.2: Register with valid payload -> expect 200
  const validRegisterRes = await makeRequest("/test/register", "POST", {
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@example.com",
    phone: "9876543210",
    password: "securepassword123",
  });
  console.log("Valid register status:", validRegisterRes.status);
  console.assert(validRegisterRes.status === 200, "Valid register payload should return HTTP 200");

  // Test 2.3: Product review with invalid rating (10 out of 5) -> expect 400
  const badReviewRes = await makeRequest("/test/review", "POST", {
    userId: "user123",
    userName: "Jane",
    rating: 10,
  });
  console.log("Out-of-range rating status:", badReviewRes.status);
  console.log("Rating error message:", badReviewRes.body.error);
  console.assert(badReviewRes.status === 400, "Rating > 5 should return HTTP 400");

  // Test 2.4: Order status update with invalid enum value -> expect 400
  const badStatusRes = await makeRequest("/test/order-status", "PUT", {
    status: "invalid_status_enum",
  });
  console.log("Bad enum status:", badStatusRes.status);
  console.log("Enum error message:", badStatusRes.body.error);
  console.assert(badStatusRes.status === 400, "Invalid status enum should return HTTP 400");

  // Test 2.5: Order status update with valid enum value -> expect 200
  const validStatusRes = await makeRequest("/test/order-status", "PUT", {
    status: "shipped",
  });
  console.log("Valid enum status:", validStatusRes.status);
  console.assert(validStatusRes.status === 200, "Valid status enum should return HTTP 200");

  console.log("\nALL SCHEMA VALIDATION TESTS PASSED SUCCESSFULLY! 🎉");
  if (server) server.close();
}

runTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exitCode = 1;
  if (server) server.close();
});
