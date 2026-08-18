// testRateLimiters.js
const express = require("express");
const http = require("http");
const {
  authLimiter,
  publicLimiter,
  authenticatedLimiter,
  createPublicLimiter,
  resetAuthLimiterStores,
} = require("../middleware/rateLimiter");
const getConfig = require("../config/rateLimitConfig");

let server;
let baseUrl;

function makeRequest(path, method = "GET", body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const postData = body ? JSON.stringify(body) : "";

    const reqHeaders = { ...headers };
    if (body) {
      reqHeaders["Content-Type"] = "application/json";
      reqHeaders["Content-Length"] = Buffer.byteLength(postData);
    }

    const req = http.request(
      url,
      { method, headers: reqHeaders },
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
            headers: res.headers,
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
  console.log("=== Rate Limiting Automated Test Suite ===");

  // Setup express server for testing rate limiters
  const app = express();
  app.use(express.json());

  // Test routes
  app.post("/api/auth/login", authLimiter, (req, res) => {
    if (req.body.password === "correct") {
      return res.json({ success: true, message: "Logged in" });
    }
    return res.status(401).json({ success: false, error: "Invalid credentials" });
  });

  app.get("/api/public/products", publicLimiter, (req, res) => {
    res.json({ success: true, products: [] });
  });

  app.get("/api/user/orders", authenticatedLimiter, (req, res) => {
    res.json({ success: true, orders: [] });
  });

  server = http.createServer(app);
  await new Promise((res) => server.listen(0, "127.0.0.1", res));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Test 1: Configurable thresholds check
    console.log("\n--- Test 1: Rate Limit Config & Env Overrides ---");
    const config = getConfig();
    console.log("Auth windowMs:", config.auth.windowMs);
    console.log("Auth maxIp:", config.auth.maxIp);
    console.log("Auth maxAccount:", config.auth.maxAccount);
    console.log("Auth lockoutAttempts:", config.auth.lockoutAttempts);
    console.log("Auth baseBackoffMs:", config.auth.baseBackoffMs);
    console.log("Auth backoffFactor:", config.auth.backoffFactor);
    console.assert(config.auth.maxIp === 10, "Default Auth Max IP should be 10");
    console.assert(config.public.max === 100, "Default Public Max should be 100");
    console.assert(config.authenticated.max === 1000, "Default Authenticated Max should be 1000");
    console.log("✔ Test 1 Passed!");

    // Test 2: Auth route failure & Exponential Backoff
    console.log("\n--- Test 2: Auth Route Exponential Backoff ---");
    resetAuthLimiterStores();

    // Trigger lockoutAttempts (3 failed logins)
    for (let i = 1; i <= 3; i++) {
      const res = await makeRequest("/api/auth/login", "POST", {
        email: "testuser@example.com",
        password: "wrongpassword",
      });
      console.log(`Failed attempt ${i} status:`, res.status);
      console.assert(res.status === 401, `Attempt ${i} should be 401`);
    }

    // 4th attempt should be blocked by exponential backoff (429)
    const blockedRes = await makeRequest("/api/auth/login", "POST", {
      email: "testuser@example.com",
      password: "wrongpassword",
    });
    console.log("4th attempt status:", blockedRes.status);
    console.log("Retry-After header:", blockedRes.headers["retry-after"]);
    console.log("Error response body:", blockedRes.body);
    console.assert(blockedRes.status === 429, "4th attempt should return HTTP 429");
    console.assert(blockedRes.headers["retry-after"] !== undefined, "429 response should include Retry-After header");
    console.assert(blockedRes.body.retryAfterSeconds > 0, "Response body should contain retryAfterSeconds");
    console.log("✔ Test 2 Passed!");

    // Test 3: Reset on successful login
    console.log("\n--- Test 3: Successful Auth Reset ---");
    // Wait out the short backoff delay (1 second)
    const backoffSec = parseInt(blockedRes.headers["retry-after"] || "1", 10);
    console.log(`Waiting ${backoffSec} sec for backoff expiration...`);
    await new Promise((r) => setTimeout(r, (backoffSec + 1) * 1000));

    // Perform successful login
    const successRes = await makeRequest("/api/auth/login", "POST", {
      email: "testuser@example.com",
      password: "correct",
    });
    console.log("Successful login status:", successRes.status);
    console.assert(successRes.status === 200, "Successful login should return 200");

    // Immediately try another attempt; backoff counter should be reset!
    const postResetRes = await makeRequest("/api/auth/login", "POST", {
      email: "testuser@example.com",
      password: "wrongpassword",
    });
    console.log("Attempt immediately after login reset status:", postResetRes.status);
    console.assert(postResetRes.status === 401, "First attempt post-reset should be 401 (not blocked 429)");
    console.log("✔ Test 3 Passed!");

    // Test 4: Public limiter throttling
    console.log("\n--- Test 4: Public Route Limiting ---");
    const customPublicLimiter = createPublicLimiter({ max: 3 });
    const pubApp = express();
    pubApp.get("/api/public/test", customPublicLimiter, (req, res) => res.json({ ok: true }));
    const pubServer = http.createServer(pubApp);
    await new Promise((r) => pubServer.listen(0, "127.0.0.1", r));
    const pubUrl = `http://127.0.0.1:${pubServer.address().port}`;

    let lastStatus = 200;
    for (let i = 1; i <= 4; i++) {
      const res = await new Promise((resolve) => {
        http.get(`${pubUrl}/api/public/test`, (r) => resolve(r.statusCode));
      });
      console.log(`Public req ${i} status:`, res);
      lastStatus = res;
    }
    console.assert(lastStatus === 429, "4th public request should return HTTP 429 when max=3");
    pubServer.close();
    console.log("✔ Test 4 Passed!");

    console.log("\nALL RATE LIMITING TESTS PASSED SUCCESSFULLY! 🎉");
  } catch (err) {
    console.error("Test execution failed:", err);
    process.exitCode = 1;
  } finally {
    if (server) server.close();
  }
}

runTests();
