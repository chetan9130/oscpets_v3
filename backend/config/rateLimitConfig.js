// rateLimitConfig.js
// Configurable thresholds for rate limiters across endpoint types

const parseEnvInt = (key, defaultValue) => {
  const value = process.env[key];
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

const parseEnvFloat = (key, defaultValue) => {
  const value = process.env[key];
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
};

const getConfig = () => ({
  auth: {
    // Window duration in milliseconds (default: 15 minutes)
    windowMs: parseEnvInt("RATE_LIMIT_AUTH_WINDOW_MS", 15 * 60 * 1000),
    // Maximum requests allowed per IP within windowMs before strict block (default: 100 in dev, 50 in prod)
    maxIp: parseEnvInt("RATE_LIMIT_AUTH_MAX_IP", process.env.NODE_ENV === "production" ? 50 : 200),
    // Maximum requests allowed per account (email/phone) within windowMs (default: 50 in dev, 20 in prod)
    maxAccount: parseEnvInt("RATE_LIMIT_AUTH_MAX_ACCOUNT", process.env.NODE_ENV === "production" ? 20 : 100),
    // Number of failed/consecutive attempts before exponential backoff delay starts (default: 10)
    lockoutAttempts: parseEnvInt("RATE_LIMIT_AUTH_LOCKOUT_ATTEMPTS", 10),
    // Base backoff delay in milliseconds (default: 500 ms)
    baseBackoffMs: parseEnvInt("RATE_LIMIT_AUTH_BASE_BACKOFF_MS", 500),
    // Exponential backoff multiplier factor (default: 1.5)
    backoffFactor: parseEnvFloat("RATE_LIMIT_AUTH_BACKOFF_FACTOR", 1.5),
    // Maximum backoff delay cap in milliseconds (default: 1 minute)
    maxBackoffMs: parseEnvInt("RATE_LIMIT_AUTH_MAX_BACKOFF_MS", 60 * 1000),
  },
  public: {
    // Window duration for public routes in ms (default: 15 minutes)
    windowMs: parseEnvInt("RATE_LIMIT_PUBLIC_WINDOW_MS", 15 * 60 * 1000),
    // Maximum requests allowed per IP for public endpoints (generous limit for dashboard polling)
    max: parseEnvInt("RATE_LIMIT_PUBLIC_MAX", process.env.NODE_ENV === "production" ? 5000 : 50000),
  },
  authenticated: {
    // Window duration for authenticated user routes in ms (default: 15 minutes)
    windowMs: parseEnvInt("RATE_LIMIT_AUTHENTICATED_WINDOW_MS", 15 * 60 * 1000),
    // Maximum requests allowed per user/token for authenticated actions (default: 10000)
    max: parseEnvInt("RATE_LIMIT_AUTHENTICATED_MAX", 10000),
  },
});

module.exports = getConfig;
