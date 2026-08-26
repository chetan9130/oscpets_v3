const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const authenticate = require("../middleware/authenticate");

// STEP 3.2 — Token Registration API (supports /register-device and /register-token)
router.post("/notifications/register-device", authenticate, notificationController.registerToken);
router.post("/notifications/register-token", authenticate, notificationController.registerToken);

// STEP 3.3 — Token Deactivation API (supports /unregister-device and /unregister-token)
router.delete("/notifications/unregister-device", authenticate, notificationController.unregisterToken);
router.post("/notifications/unregister-device", authenticate, notificationController.unregisterToken);
router.delete("/notifications/unregister-token", authenticate, notificationController.unregisterToken);
router.post("/notifications/unregister-token", authenticate, notificationController.unregisterToken);

// Backwards-compatible legacy endpoints
router.post("/notifications/push-token", authenticate, notificationController.registerToken);
router.post("/users/push-token", authenticate, notificationController.registerToken);

// STEP 8 — Test Endpoint (Dev / Test)
router.post("/notifications/test", authenticate, notificationController.testNotification);
router.get("/notifications/my-tokens", authenticate, notificationController.getMyTokens);

// STEP 7 — Notification REST APIs
router.get("/notifications", authenticate, notificationController.getNotifications);
router.get("/notifications/unread-count", authenticate, notificationController.getUnreadCount);
router.get("/notifications/preferences", authenticate, notificationController.getPreferences);
router.put("/notifications/preferences", authenticate, notificationController.updatePreferences);
router.patch("/notifications/preferences", authenticate, notificationController.updatePreferences);
router.patch("/notifications/read-all", authenticate, notificationController.markAllAsRead);
router.get("/notifications/:id", authenticate, notificationController.getNotificationById);
router.patch("/notifications/:id/read", authenticate, notificationController.markAsRead);
router.delete("/notifications/:id", authenticate, notificationController.deleteNotification);
router.delete("/notifications", authenticate, notificationController.clearAllNotifications);

module.exports = router;
