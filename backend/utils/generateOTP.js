const crypto = require("crypto");

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 * @returns {string} 6-digit string OTP
 */
const generateOTP = () => {
  const num = crypto.randomInt(100000, 1000000);
  return num.toString();
};

module.exports = generateOTP;
