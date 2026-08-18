const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Middleware to authenticate requests using JWT Access Tokens
 */
const authenticate = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Access denied. No token provided.",
      });
    }

    const secret = process.env.JWT_SECRET || "dev_only_jwt_secret_change_in_env";
    const decoded = jwt.verify(token, secret);

    // Find user in database
    const user = await User.findById(decoded.id).select("-password -otp -otpExpires");

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid token or user no longer exists.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        error: "Token has expired. Please log in again.",
        expired: true,
      });
    }
    return res.status(401).json({
      success: false,
      error: "Invalid token authentication failed.",
    });
  }
};

module.exports = authenticate;
