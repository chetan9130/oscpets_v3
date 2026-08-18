const authenticate = require("./authenticate");

/**
 * Middleware factory for role-based access control (RBAC).
 * Expects `req.user` to be populated by `authenticate` middleware.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "Authentication required.",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden. Access restricted to roles: ${roles.join(", ")}.`,
      });
    }

    next();
  };
};

// Specialized role authorization middlewares (combined with authenticate)
const authenticateUser = [authenticate, authorize("user", "admin")];
const authenticateAdmin = [authenticate, authorize("admin")];
const authenticateVendor = [authenticate, authorize("vendor", "admin")];
const authenticateVet = [authenticate, authorize("vet", "admin")];
const authenticateDelivery = [authenticate, authorize("delivery", "admin")];
const authenticateAgent = [authenticate, authorize("agent", "admin")];

module.exports = {
  authorize,
  authenticateUser,
  authenticateAdmin,
  authenticateVendor,
  authenticateVet,
  authenticateDelivery,
  authenticateAgent,
};
