/**
 * Input Validators for Authentication Requests
 */

const validateEmail = (email) => {
  if (!email || typeof email !== "string") return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
};

const validatePhone = (phone) => {
  if (!phone || typeof phone !== "string") return false;
  // Validates 10-digit Indian mobile number starting with 6, 7, 8, or 9
  const re = /^[6-9]\d{9}$/;
  return re.test(phone.trim());
};

const validatePassword = (password) => {
  if (!password || typeof password !== "string") return false;
  return password.length >= 6;
};

const validateOTP = (otp) => {
  if (!otp || typeof otp !== "string") return false;
  return /^\d{6}$/.test(otp.trim());
};

const sanitizeInput = (str) => {
  if (typeof str !== "string") return str;
  return str.trim();
};

module.exports = {
  validateEmail,
  validatePhone,
  validatePassword,
  validateOTP,
  sanitizeInput,
};
