const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const authenticate = require("../middleware/authenticate");

// All notification routes require authenticated user
router.get("/notifications", authenticate, notificationController.getNotifications);
router.get("/notifications/unread-count", authenticate, notificationController.getUnreadCount);
router.get("/notifications/preferences", authenticate, notificationController.getPreferences);
router.patch("/notifications/preferences", authenticate, notificationController.updatePreferences);
router.patch("/notifications/read-all", authenticate, notificationController.markAllAsRead);
router.get("/notifications/:id", authenticate, notificationController.getNotificationById);
router.patch("/notifications/:id/read", authenticate, notificationController.markAsRead);
router.delete("/notifications/:id", authenticate, notificationController.deleteNotification);
router.delete("/notifications", authenticate, notificationController.clearAllNotifications);

// Push token registration (support both authenticated and direct payload with userId)
router.post("/notifications/push-token", (req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, next);
  }
  next();
}, notificationController.registerPushToken);

// Fallback alias for mobile endpoint POST /api/users/push-token
router.post("/users/push-token", (req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, next);
  }
  next();
}, notificationController.registerPushToken);

module.exports = router;
