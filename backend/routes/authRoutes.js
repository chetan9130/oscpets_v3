const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Primary Auth API Routes (/api/auth/*)
router.post("/register", authLimiter, validate(schemas.auth.register), authController.register);
router.post("/verify-email", authLimiter, validate(schemas.auth.verifyEmail), authController.verifyEmail);
router.post("/resend-otp", authLimiter, validate(schemas.auth.resendOTP), authController.resendOTP);
router.post("/login", authLimiter, validate(schemas.auth.login), authController.login);
router.post("/logout", authController.logout);
router.post("/forgot-password", authLimiter, validate(schemas.auth.forgotPassword), authController.forgotPassword);
router.post("/verify-reset-otp", authLimiter, validate(schemas.auth.verifyResetOTP), authController.verifyResetOTP);
router.post("/reset-password", authLimiter, validate(schemas.auth.resetPassword), authController.resetPassword);
router.post("/phone/send-otp", authLimiter, validate(schemas.auth.phoneSendOtp), authController.sendPhoneOTP);
router.post("/phone/verify-otp", authLimiter, validate(schemas.auth.phoneVerifyOtp), authController.verifyPhoneOTP);
router.get("/profile", authenticate, authController.getProfile);

module.exports = router;
