const jwt = require("jsonwebtoken");

/**
 * Generates a 7-day JWT Access Token containing user ID, email, and role.
 * Enforces process.env.JWT_SECRET requirement to prevent hardcoded secret vulnerabilities.
 * @param {object} user User object containing _id, email, and role
 * @returns {string} JWT Token
 */
const generateToken = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role || "user",
  };

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: JWT_SECRET environment variable is missing in production.");
    } else {
      console.warn("⚠️ JWT_SECRET environment variable is not set. Using local development fallback.");
    }
  }

  const activeSecret = secret || "dev_only_jwt_secret_change_in_env";
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

  return jwt.sign(payload, activeSecret, { expiresIn });
};

module.exports = generateToken;
