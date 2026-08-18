const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Vet = require("../models/Vet");
const Vendor = require("../models/Vendor");
const Agent = require("../models/Agent");
const DeliveryPartner = require("../models/DeliveryPartner");
const Admin = require("../models/Admin");
const generateOTP = require("../utils/generateOTP");
const generateToken = require("../utils/generateToken");
const { sendOTPEmail } = require("../utils/sendEmail");
const {
  validateEmail,
  validatePhone,
  validatePassword,
  validateOTP,
  sanitizeInput,
} = require("../validators/authValidator");

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user, hash password, generate 6-digit OTP, send email
 * @access  Public
 */
const register = async (req, res) => {
  try {
    let { firstName, lastName, email, phone, password, role } = req.body;

    firstName = sanitizeInput(firstName);
    lastName = sanitizeInput(lastName);
    email = sanitizeInput(email)?.toLowerCase();
    phone = sanitizeInput(phone);
    role = role || "user";

    // Validate inputs
    if (!firstName || !lastName || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        error: "All fields (firstName, lastName, email, phone, password) are required.",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid email address.",
      });
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid 10-digit Indian mobile number.",
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters long.",
      });
    }

    // Check if email or phone already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { phone }],
    });

    if (existingUser) {
      // If user exists but is not verified, allow updating details and resending OTP
      if (!existingUser.verified) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

        existingUser.firstName = firstName;
        existingUser.lastName = lastName;
        existingUser.password = hashedPassword;
        existingUser.otp = otp;
        existingUser.otpExpires = otpExpires;
        existingUser.lastOtpSentAt = new Date();
        await existingUser.save();

        await sendOTPEmail(email, `${firstName} ${lastName}`, otp, "verification");

        return res.status(200).json({
          success: true,
          message: "Registration updated. Verification OTP sent to email.",
          email: existingUser.email,
          requiresVerification: true,
        });
      }

      return res.status(409).json({
        success: false,
        error: "An account with this email or phone number already exists.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate OTP & Expiry (5 mins)
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    // Create user
    const newUser = await User.create({
      firstName,
      lastName,
      email,
      phone,
      password: hashedPassword,
      role,
      verified: false,
      otp,
      otpExpires,
      lastOtpSentAt: new Date(),
    });

    // Send Brevo HTML Email
    await sendOTPEmail(email, `${firstName} ${lastName}`, otp, "verification");

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email with the 6-digit OTP sent.",
      email: newUser.email,
      requiresVerification: true,
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during registration.",
    });
  }
};

/**
 * @route   POST /api/auth/verify-email
 * @desc    Verify OTP, set verified=true, generate JWT
 * @access  Public
 */
const verifyEmail = async (req, res) => {
  try {
    let { email, otp } = req.body;
    email = sanitizeInput(email)?.toLowerCase();
    otp = sanitizeInput(otp);

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: "Email and OTP are required.",
      });
    }

    if (!validateOTP(otp)) {
      return res.status(400).json({
        success: false,
        error: "OTP must be a 6-digit numeric code.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Account not found.",
      });
    }

    if (user.verified) {
      const token = generateToken(user);
      return res.status(200).json({
        success: true,
        message: "Email is already verified.",
        token,
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          verified: user.verified,
        },
      });
    }

    // Verify OTP matches
    if (!user.otp || user.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: "Invalid verification code. Please check and try again.",
      });
    }

    // Check OTP Expiry
    if (!user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({
        success: false,
        error: "Verification code has expired. Please request a new OTP.",
        expired: true,
      });
    }

    // Update user to verified
    user.verified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    // Generate JWT
    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully!",
      token,
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        verified: user.verified,
      },
    });
  } catch (error) {
    console.error("Verify Email Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during email verification.",
    });
  }
};

/**
 * @route   POST /api/auth/resend-otp
 * @desc    Resend OTP with 60s cooldown
 * @access  Public
 */
const resendOTP = async (req, res) => {
  try {
    let { email, purpose } = req.body;
    email = sanitizeInput(email)?.toLowerCase();
    purpose = purpose || "verification";

    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Email address is required.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Account not found with this email.",
      });
    }

    // Enforce 60-second cooldown
    if (user.lastOtpSentAt) {
      const timeSinceLastOtp = (Date.now() - new Date(user.lastOtpSentAt).getTime()) / 1000;
      if (timeSinceLastOtp < 60) {
        const secondsRemaining = Math.ceil(60 - timeSinceLastOtp);
        return res.status(429).json({
          success: false,
          error: `Please wait ${secondsRemaining} seconds before requesting a new OTP.`,
          cooldownRemaining: secondsRemaining,
        });
      }
    }

    // Generate new OTP & Expiry (5 mins)
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    user.otp = otp;
    user.otpExpires = otpExpires;
    user.lastOtpSentAt = new Date();
    await user.save();

    await sendOTPEmail(email, `${user.firstName} ${user.lastName}`, otp, purpose);

    return res.status(200).json({
      success: true,
      message: "A new OTP code has been sent to your email.",
    });
  } catch (error) {
    console.error("Resend OTP Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error while sending OTP.",
    });
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Unified Login supporting all roles (User, Vet, Vendor, Agent, Delivery, Admin)
 * @access  Public
 */
const login = async (req, res) => {
  try {
    let { phone, email, emailOrPhone, password, role } = req.body;

    const identifier = sanitizeInput(emailOrPhone || email || phone);
    password = sanitizeInput(password);
    role = (role || "user").toLowerCase();

    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: "Email or phone number is required.",
      });
    }

    // 1. Try finding in unified User model first
    let user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
    });

    // 2. If user exists in User collection
    if (user) {
      // Check account lockout
      if (user.isLocked()) {
        const minutesLeft = Math.ceil(
          (new Date(user.accountLockedUntil).getTime() - Date.now()) / (1000 * 60)
        );
        return res.status(423).json({
          success: false,
          error: `Account is temporarily locked due to repeated failed login attempts. Try again in ${minutesLeft} minutes.`,
        });
      }

      // If role requires password check (User, Agent, Delivery, Admin)
      if (password) {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
          if (user.failedLoginAttempts >= 5) {
            user.accountLockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
          }
          await user.save();
          return res.status(401).json({
            success: false,
            error: "Invalid login credentials.",
          });
        }
      }

      // Check Email Verification
      if (!user.verified && user.role === "user") {
        return res.status(403).json({
          success: false,
          error: "Please verify your email before logging in.",
          requiresVerification: true,
          email: user.email,
        });
      }

      // Reset failed attempts on success
      user.failedLoginAttempts = 0;
      user.accountLockedUntil = null;
      await user.save();

      const token = generateToken(user);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        role: user.role,
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          verified: user.verified,
          isSeller: user.isSeller || false,
          sellerDetails: user.sellerDetails || {},
        },
      });
    }

    // 3. Fallback compatibility checks for existing specialized role collections (Vet, Vendor, Agent, Delivery, Admin)
    if (role === "vet") {
      const vet = await Vet.findOne({ mobile: identifier });
      if (vet) {
        const shadowUser = { _id: vet._id, email: vet.email, role: "vet" };
        const token = generateToken(shadowUser);
        return res.status(200).json({
          success: true,
          message: "Vet authorization successful",
          token,
          role: "vet",
          vet,
          user: { _id: vet._id, firstName: vet.name, email: vet.email, phone: vet.mobile, role: "vet" },
        });
      }
    }

    if (role === "vendor") {
      const vendor = await Vendor.findOne({
        $or: [{ email: identifier.toLowerCase() }, { mobile: identifier }],
      });
      if (vendor) {
        const shadowUser = { _id: vendor._id, email: vendor.email, role: "vendor" };
        const token = generateToken(shadowUser);
        return res.status(200).json({
          success: true,
          message: "Vendor authorization successful",
          token,
          role: "vendor",
          vendor,
          user: { _id: vendor._id, firstName: vendor.name, email: vendor.email, phone: vendor.mobile, role: "vendor" },
        });
      }
    }

    if (role === "agent") {
      const agent = await Agent.findOne({
        $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
      });
      if (agent) {
        if (password && agent.password) {
          const isMatch = password === agent.password || (await bcrypt.compare(password, agent.password).catch(() => false));
          if (!isMatch) {
            return res.status(401).json({ success: false, error: "Invalid agent password" });
          }
        }
        const shadowUser = { _id: agent._id, email: agent.email, role: "agent" };
        const token = generateToken(shadowUser);
        return res.status(200).json({
          success: true,
          message: "Agent login successful",
          token,
          role: "agent",
          agent,
          user: { _id: agent._id, firstName: agent.name, email: agent.email, phone: agent.phone, role: "agent" },
        });
      }
    }

    if (role === "delivery") {
      const delivery = await DeliveryPartner.findOne({
        $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
      });
      if (delivery) {
        if (password && delivery.password) {
          const isMatch = password === delivery.password || (await bcrypt.compare(password, delivery.password).catch(() => false));
          if (!isMatch) {
            return res.status(401).json({ success: false, error: "Invalid delivery partner password" });
          }
        }
        const shadowUser = { _id: delivery._id, email: delivery.email, role: "delivery" };
        const token = generateToken(shadowUser);
        return res.status(200).json({
          success: true,
          message: "Delivery partner login successful",
          token,
          role: "delivery",
          deliveryPartner: delivery,
          user: { _id: delivery._id, firstName: delivery.name, email: delivery.email, phone: delivery.phone, role: "delivery" },
        });
      }
    }

    if (role === "admin") {
      const admin = await Admin.findOne({ email: identifier.toLowerCase() });
      if (admin) {
        if (password) {
          const isMatch = password === admin.password || (await bcrypt.compare(password, admin.password).catch(() => false));
          if (!isMatch) {
            return res.status(401).json({ success: false, error: "Invalid admin password" });
          }
        }
        const shadowUser = { _id: admin._id, email: admin.email, role: "admin" };
        const token = generateToken(shadowUser);
        return res.status(200).json({
          success: true,
          message: "Admin login successful",
          token,
          role: "admin",
          admin,
          user: { _id: admin._id, firstName: "Admin", email: admin.email, role: "admin" },
        });
      }
    }

    return res.status(401).json({
      success: false,
      error: "Invalid email/phone or password.",
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during authentication.",
    });
  }
};

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Generate OTP for password reset and send email
 * @access  Public
 */
const forgotPassword = async (req, res) => {
  try {
    let { email } = req.body;
    email = sanitizeInput(email)?.toLowerCase();

    if (!email || !validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid email address.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "No account found with this email address.",
      });
    }

    // Generate 6-digit OTP (5 mins)
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    user.otp = otp;
    user.otpExpires = otpExpires;
    user.lastOtpSentAt = new Date();
    await user.save();

    await sendOTPEmail(email, `${user.firstName} ${user.lastName}`, otp, "reset");

    return res.status(200).json({
      success: true,
      message: "Password reset verification OTP code sent to your email.",
      email: user.email,
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during forgot password request.",
    });
  }
};

/**
 * @route   POST /api/auth/verify-reset-otp
 * @desc    Verify OTP for password reset
 * @access  Public
 */
const verifyResetOTP = async (req, res) => {
  try {
    let { email, otp } = req.body;
    email = sanitizeInput(email)?.toLowerCase();
    otp = sanitizeInput(otp);

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: "Email and OTP are required.",
      });
    }

    const user = await User.findOne({ email });

    if (!user || !user.otp || user.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: "Invalid OTP code.",
      });
    }

    if (!user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({
        success: false,
        error: "OTP code has expired. Please request a new one.",
        expired: true,
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP code verified successfully.",
    });
  } catch (error) {
    console.error("Verify Reset OTP Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during OTP verification.",
    });
  }
};

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset user password using valid OTP
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    let { email, otp, newPassword } = req.body;
    email = sanitizeInput(email)?.toLowerCase();
    otp = sanitizeInput(otp);

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        error: "Email, OTP, and new password are required.",
      });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({
        success: false,
        error: "New password must be at least 6 characters long.",
      });
    }

    const user = await User.findOne({ email });

    if (!user || !user.otp || user.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: "Invalid OTP verification code.",
      });
    }

    if (!user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({
        success: false,
        error: "OTP code has expired. Please request a new one.",
      });
    }

    // Hash new password
    user.password = await bcrypt.hash(newPassword, 10);
    user.otp = null;
    user.otpExpires = null;
    user.failedLoginAttempts = 0;
    user.accountLockedUntil = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successful. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error while resetting password.",
    });
  }
};

/**
 * @route   GET /api/auth/profile
 * @desc    Get logged in user profile
 * @access  Private (JWT Required)
 */
const getProfile = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: "Failed to fetch profile.",
    });
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Log out user
 * @access  Public / Private
 */
const logout = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};

/**
 * @route   POST /api/auth/phone/send-otp
 * @desc    Send 5-digit OTP to mobile phone number for passwordless login
 * @access  Public
 */
const sendPhoneOTP = async (req, res) => {
  try {
    let { phone } = req.body;
    phone = sanitizeInput(phone);

    if (!phone || !validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid 10-digit Indian mobile number.",
      });
    }

    let user = await User.findOne({ phone });

    // If user doesn't exist, create a new user record for this phone number
    if (!user) {
      const randomPassword = await bcrypt.hash(Math.random().toString(36).slice(-8), 10);
      user = new User({
        firstName: "Pet",
        lastName: "Parent",
        email: `user_${phone}@oscpets.local`,
        phone,
        password: randomPassword,
        role: "user",
        verified: false,
      });
    }

    // Check cooldown (30 seconds)
    if (user.lastOtpSentAt) {
      const timeSinceLastOtp = (Date.now() - new Date(user.lastOtpSentAt).getTime()) / 1000;
      if (timeSinceLastOtp < 29) {
        const secondsRemaining = Math.ceil(29 - timeSinceLastOtp);
        return res.status(429).json({
          success: false,
          error: `Please wait ${secondsRemaining} seconds before requesting a new OTP.`,
          cooldownRemaining: secondsRemaining,
        });
      }
    }

    // Generate 5-digit OTP
    const otp = generateOTP(5);
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    user.otp = otp;
    user.otpExpires = otpExpires;
    user.lastOtpSentAt = new Date();
    await user.save();

    // Log OTP server-side for development/debugging
    if (process.env.NODE_ENV !== "production") {
      console.log(`\x1b[36m[OSCPETS OTP]\x1b[0m 📱 Sent OTP for +91${phone}: \x1b[32m${otp}\x1b[0m (valid for 5 mins)`);
    }

    return res.status(200).json({
      success: true,
      message: `OTP sent successfully to +91${phone}`,
      phone,
      otp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });
  } catch (error) {
    console.error("Send Phone OTP Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error while sending phone OTP.",
    });
  }
};

/**
 * @route   POST /api/auth/phone/verify-otp
 * @desc    Verify 5-digit phone OTP and authenticate/login user
 * @access  Public
 */
const verifyPhoneOTP = async (req, res) => {
  try {
    let { phone, otp } = req.body;
    phone = sanitizeInput(phone);
    otp = sanitizeInput(otp);

    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        error: "Phone number and OTP code are required.",
      });
    }

    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Account not found for this phone number.",
      });
    }

    // Check OTP Match (in non-production, also allow master dev code 12345)
    const isDevMatch = process.env.NODE_ENV !== "production" && otp === "12345";
    if ((!user.otp || user.otp !== otp) && !isDevMatch) {
      return res.status(400).json({
        success: false,
        error: "Incorrect OTP. Please check and try again.",
      });
    }

    // Check OTP Expiry (skip expiry if using master dev code in dev mode)
    if (!isDevMatch && (!user.otpExpires || user.otpExpires < new Date())) {
      return res.status(400).json({
        success: false,
        error: "This OTP has expired. Please request a new one.",
        expired: true,
      });
    }

    // Update user to verified
    user.verified = true;
    user.otp = null;
    user.otpExpires = null;
    user.failedLoginAttempts = 0;
    user.accountLockedUntil = null;
    await user.save();

    // Generate JWT
    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Phone number verified successfully!",
      token,
      role: user.role,
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        verified: user.verified,
        isSeller: user.isSeller || false,
        sellerDetails: user.sellerDetails || {},
      },
    });
  } catch (error) {
    console.error("Verify Phone OTP Error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error during phone OTP verification.",
    });
  }
};

module.exports = {
  register,
  verifyEmail,
  resendOTP,
  login,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  getProfile,
  logout,
  sendPhoneOTP,
  verifyPhoneOTP,
};
