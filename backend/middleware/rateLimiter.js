const rateLimit = require("express-rate-limit");
const getConfig = require("../config/rateLimitConfig");

// In-memory tracking stores for Auth exponential backoff & dual (IP + Account) limiting
const ipStore = new Map();
const accountStore = new Map();

// Periodic store cleanup to prevent memory leaks (runs every 10 minutes)
setInterval(() => {
  const config = getConfig();
  const now = Date.now();
  
  for (const [ip, data] of ipStore.entries()) {
    data.attempts = data.attempts.filter((t) => now - t < config.auth.windowMs);
    if (data.attempts.length === 0 && now >= data.nextAllowedTime && data.consecutiveFailures === 0) {
      ipStore.delete(ip);
    }
  }

  for (const [acc, data] of accountStore.entries()) {
    data.attempts = data.attempts.filter((t) => now - t < config.auth.windowMs);
    if (data.attempts.length === 0 && now >= data.nextAllowedTime && data.consecutiveFailures === 0) {
      accountStore.delete(acc);
    }
  }
}, 10 * 60 * 1000).unref();

function getOrCreateEntry(store, key) {
  if (!store.has(key)) {
    store.set(key, {
      attempts: [],
      consecutiveFailures: 0,
      nextAllowedTime: 0,
    });
  }
  return store.get(key);
}

/**
 * Stricter Auth Rate Limiter
 * Combines Per-IP & Per-Account rate limiting with Exponential Backoff.
 * All limits are configurable via backend/config/rateLimitConfig.js & environment variables.
 */
const authLimiter = (req, res, next) => {
  const config = getConfig().auth;
  const now = Date.now();

  const clientIp =
    req.ip ||
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    "unknown-ip";

  const rawAccount =
    req.body?.email ||
    req.body?.phone ||
    req.body?.mobile ||
    req.body?.emailOrPhone ||
    req.body?.username;

  const accountKey = rawAccount ? String(rawAccount).toLowerCase().trim() : null;

  const ipEntry = getOrCreateEntry(ipStore, clientIp);
  const accountEntry = accountKey ? getOrCreateEntry(accountStore, accountKey) : null;

  // Purge expired attempts outside active windowMs
  ipEntry.attempts = ipEntry.attempts.filter((t) => now - t < config.windowMs);
  if (accountEntry) {
    accountEntry.attempts = accountEntry.attempts.filter((t) => now - t < config.windowMs);
  }

  // 1. Check Exponential Backoff restriction
  const requiredNextAllowedTime = Math.max(
    ipEntry.nextAllowedTime,
    accountEntry ? accountEntry.nextAllowedTime : 0
  );

  if (now < requiredNextAllowedTime) {
    const waitMs = requiredNextAllowedTime - now;
    const waitSec = Math.ceil(waitMs / 1000);

    res.setHeader("Retry-After", waitSec);
    return res.status(429).json({
      success: false,
      error: `Too many authentication attempts. Exponential backoff active. Please try again after ${waitSec} seconds.`,
      retryAfterSeconds: waitSec,
    });
  }

  // 2. Check maximum window attempts threshold (IP & Account)
  if (ipEntry.attempts.length >= config.maxIp) {
    const waitSec = Math.ceil(config.windowMs / 1000);
    res.setHeader("Retry-After", waitSec);
    return res.status(429).json({
      success: false,
      error: "Too many authentication requests from this IP. Please try again later.",
      retryAfterSeconds: waitSec,
    });
  }

  if (accountEntry && accountEntry.attempts.length >= config.maxAccount) {
    const waitSec = Math.ceil(config.windowMs / 1000);
    res.setHeader("Retry-After", waitSec);
    return res.status(429).json({
      success: false,
      error: "Too many authentication requests for this account. Please try again later.",
      retryAfterSeconds: waitSec,
    });
  }

  // Record this attempt
  ipEntry.attempts.push(now);
  if (accountEntry) accountEntry.attempts.push(now);

  // Hook into response finish to update failure counts and calculate exponential backoff delay
  res.on("finish", () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      // Successful auth: reset failure counts and backoff delay
      ipEntry.consecutiveFailures = 0;
      ipEntry.nextAllowedTime = 0;
      if (accountEntry) {
        accountEntry.consecutiveFailures = 0;
        accountEntry.nextAllowedTime = 0;
      }
    } else if (res.statusCode >= 400) {
      // Failed auth: increment consecutive failures and set exponential backoff
      ipEntry.consecutiveFailures += 1;
      if (accountEntry) accountEntry.consecutiveFailures += 1;

      const currentFailures = Math.max(
        ipEntry.consecutiveFailures,
        accountEntry ? accountEntry.consecutiveFailures : 0
      );

      if (currentFailures >= config.lockoutAttempts) {
        const expMultiplier = Math.pow(
          config.backoffFactor,
          currentFailures - config.lockoutAttempts
        );
        const delayMs = Math.min(config.baseBackoffMs * expMultiplier, config.maxBackoffMs);
        const nextTime = Date.now() + delayMs;

        ipEntry.nextAllowedTime = nextTime;
        if (accountEntry) accountEntry.nextAllowedTime = nextTime;
      }
    }
  });

  next();
};

/**
 * Factory for Moderate Public Endpoints Rate Limiter
 */
const createPublicLimiter = (options = {}) => {
  const config = getConfig().public;
  return rateLimit({
    windowMs: options.windowMs || config.windowMs,
    max: options.max || config.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: "Too many requests to public endpoints. Please slow down.",
    },
  });
};

/**
 * Factory for Looser Authenticated User Actions Rate Limiter
 */
const createAuthenticatedLimiter = (options = {}) => {
  const config = getConfig().authenticated;
  return rateLimit({
    windowMs: options.windowMs || config.windowMs,
    max: options.max || config.max,
    keyGenerator: (req) =>
      req.user?.id ||
      req.user?._id ||
      req.headers.authorization ||
      req.ip ||
      "unknown-user",
    standardHeaders: true,
    legacyHeaders: false,
    validate: { keyGeneratorIpFallback: false },
    message: {
      success: false,
      error: "Rate limit exceeded for authenticated actions. Please slow down.",
    },
  });
};

const publicLimiter = createPublicLimiter();
const authenticatedLimiter = createAuthenticatedLimiter();

// Helper for testing/manual store reset if needed
const resetAuthLimiterStores = () => {
  ipStore.clear();
  accountStore.clear();
};

module.exports = {
  authLimiter,
  publicLimiter,
  authenticatedLimiter,
  createPublicLimiter,
  createAuthenticatedLimiter,
  resetAuthLimiterStores,
  otpLimiter: authLimiter, // Legacy export alias
};
