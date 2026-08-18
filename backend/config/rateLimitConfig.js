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
    // Maximum requests allowed per IP within windowMs before strict block (default: 10)
    maxIp: parseEnvInt("RATE_LIMIT_AUTH_MAX_IP", 10),
    // Maximum requests allowed per account (email/phone) within windowMs (default: 5)
    maxAccount: parseEnvInt("RATE_LIMIT_AUTH_MAX_ACCOUNT", 5),
    // Number of failed/consecutive attempts before exponential backoff delay starts (default: 3)
    lockoutAttempts: parseEnvInt("RATE_LIMIT_AUTH_LOCKOUT_ATTEMPTS", 3),
    // Base backoff delay in milliseconds (default: 1000 ms = 1 sec)
    baseBackoffMs: parseEnvInt("RATE_LIMIT_AUTH_BASE_BACKOFF_MS", 1000),
    // Exponential backoff multiplier factor (default: 2)
    backoffFactor: parseEnvFloat("RATE_LIMIT_AUTH_BACKOFF_FACTOR", 2),
    // Maximum backoff delay cap in milliseconds (default: 5 minutes)
    maxBackoffMs: parseEnvInt("RATE_LIMIT_AUTH_MAX_BACKOFF_MS", 5 * 60 * 1000),
  },
  public: {
    // Window duration for public routes in ms (default: 15 minutes)
    windowMs: parseEnvInt("RATE_LIMIT_PUBLIC_WINDOW_MS", 15 * 60 * 1000),
    // Maximum requests allowed per IP for public endpoints (default: 100)
    max: parseEnvInt("RATE_LIMIT_PUBLIC_MAX", 100),
  },
  authenticated: {
    // Window duration for authenticated user routes in ms (default: 15 minutes)
    windowMs: parseEnvInt("RATE_LIMIT_AUTHENTICATED_WINDOW_MS", 15 * 60 * 1000),
    // Maximum requests allowed per user/token for authenticated actions (default: 1000)
    max: parseEnvInt("RATE_LIMIT_AUTHENTICATED_MAX", 1000),
  },
});

module.exports = getConfig;
