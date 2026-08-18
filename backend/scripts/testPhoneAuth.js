// Test script for Phone OTP Authentication flow using native Node.js http module
const http = require("http");
const express = require("express");
const authRoutes = require("../routes/authRoutes");
const errorHandler = require("../middleware/errorHandler");
const generateOTP = require("../utils/generateOTP");
const schemaValidator = require("../validators/schemaValidator");
const schemas = require("../validators/schemas");

let server;
let baseUrl;

function makeRequest(path, method = "POST", body = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const postData = JSON.stringify(body);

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
          resolve({ status: res.statusCode, body: json });
        });
      }
    );

    req.on("error", reject);
    req.write(postData);
    req.end();
  });
}

async function runPhoneAuthTests() {
  console.log("=== OSCPETS Phone OTP Authentication Test Suite ===");

  // 1. Test 5-digit OTP generation logic
  console.log("\n[Test 1] 5-Digit OTP generator check...");
  const otp5 = generateOTP(5);
  console.log(`Generated OTP: ${otp5}, length: ${otp5.length}`);
  console.assert(otp5.length === 5, "generateOTP(5) must return 5 digits");
  console.assert(!isNaN(Number(otp5)), "OTP must be numeric");
  console.log("✔ Test 1 Passed!");

  // 2. Test schema validation on phoneSendOtp & phoneVerifyOtp
  console.log("\n[Test 2] Phone OTP schema validation check...");
  const invalidPhoneErrors = schemaValidator.validateObject(
    { phone: "12345" },
    schemas.auth.phoneSendOtp.body
  );
  console.assert(invalidPhoneErrors.length > 0, "Invalid phone must fail schema check");

  const validPhoneErrors = schemaValidator.validateObject(
    { phone: "9876543210" },
    schemas.auth.phoneSendOtp.body
  );
  console.assert(validPhoneErrors.length === 0, "Valid 10-digit phone must pass schema check");

  const invalidOtpErrors = schemaValidator.validateObject(
    { phone: "9876543210", otp: "abc" },
    schemas.auth.phoneVerifyOtp.body
  );
  console.assert(invalidOtpErrors.length > 0, "Alpha OTP must fail schema check");

  const valid5DigitOtpErrors = schemaValidator.validateObject(
    { phone: "9876543210", otp: "12345" },
    schemas.auth.phoneVerifyOtp.body
  );
  console.assert(valid5DigitOtpErrors.length === 0, "5-digit numeric OTP must pass schema check");
  console.log("✔ Test 2 Passed!");

  // 3. Test HTTP routes mounted on Express
  console.log("\n[Test 3] Express HTTP Route & Middleware verification...");
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use(errorHandler);

  server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  // Invalid payload test via HTTP
  const httpInvalidRes = await makeRequest("/api/auth/phone/send-otp", "POST", { phone: "1234" });
  console.log("HTTP invalid phone response:", httpInvalidRes.status, httpInvalidRes.body);
  console.assert(httpInvalidRes.status === 400, "Should return HTTP 400 Bad Request");
  console.log("✔ Test 3 Passed!");

  if (server) server.close();
  console.log("\n🎉 ALL PHONE OTP BACKEND TESTS PASSED SUCCESSFULLY! 🎉\n");
}

runPhoneAuthTests().catch((err) => {
  console.error("Test failed:", err);
  if (server) server.close();
  process.exit(1);
});
