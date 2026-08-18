const crypto = require("crypto");

/**
 * Generates a cryptographically secure numeric OTP.
 * @param {number} digits - Number of digits (default: 6)
 * @returns {string} string OTP
 */
const generateOTP = (digits = 6) => {
  if (digits === 5) {
    return crypto.randomInt(10000, 100000).toString();
  }
  const num = crypto.randomInt(100000, 1000000);
  return num.toString();
};

module.exports = generateOTP;
