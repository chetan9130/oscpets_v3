const notificationService = require("../services/notificationService");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");

/**
 * Controller for managing user notifications, tokens, and preferences
 */
const notificationController = {
  // GET /api/notifications
  async getNotifications(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const { page = 1, limit = 20, category, unreadOnly } = req.query;

      const result = await notificationService.getUserNotifications(userId, {
        page,
        limit,
        category,
        unreadOnly,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (err) {
      console.error("Error fetching notifications:", err);
      res.status(500).json({ success: false, error: "Failed to fetch notifications" });
    }
  },

  // GET /api/notifications/unread-count
  async getUnreadCount(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const unreadCount = await notificationService.getUnreadCount(userId);
      res.json({ success: true, unreadCount });
    } catch (err) {
      console.error("Error fetching unread count:", err);
      res.status(500).json({ success: false, error: "Failed to fetch unread count" });
    }
  },

  // GET /api/notifications/:id
  async getNotificationById(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const notification = await Notification.findOne({
        _id: req.params.id,
        recipient: userId,
      });

      if (!notification) {
        return res.status(404).json({ success: false, error: "Notification not found" });
      }

      res.json({ success: true, notification });
    } catch (err) {
      console.error("Error fetching notification details:", err);
      res.status(500).json({ success: false, error: "Failed to fetch notification" });
    }
  },

  // PATCH /api/notifications/:id/read
  async markAsRead(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const notification = await notificationService.markAsRead(req.params.id, userId);

      if (!notification) {
        return res.status(404).json({ success: false, error: "Notification not found" });
      }

      res.json({ success: true, notification });
    } catch (err) {
      console.error("Error marking notification as read:", err);
      res.status(500).json({ success: false, error: "Failed to update notification" });
    }
  },

  // PATCH /api/notifications/read-all
  async markAllAsRead(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      await notificationService.markAllAsRead(userId);
      res.json({ success: true, message: "All notifications marked as read" });
    } catch (err) {
      console.error("Error marking all notifications as read:", err);
      res.status(500).json({ success: false, error: "Failed to update notifications" });
    }
  },

  // DELETE /api/notifications/:id
  async deleteNotification(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const deleted = await notificationService.deleteNotification(req.params.id, userId);

      if (!deleted) {
        return res.status(404).json({ success: false, error: "Notification not found" });
      }

      res.json({ success: true, message: "Notification deleted successfully" });
    } catch (err) {
      console.error("Error deleting notification:", err);
      res.status(500).json({ success: false, error: "Failed to delete notification" });
    }
  },

  // DELETE /api/notifications
  async clearAllNotifications(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      await notificationService.clearAllNotifications(userId);
      res.json({ success: true, message: "All notifications cleared" });
    } catch (err) {
      console.error("Error clearing notifications:", err);
      res.status(500).json({ success: false, error: "Failed to clear notifications" });
    }
  },

  // STEP 3.2 — POST /api/notifications/register-token
  async registerToken(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const { token, pushToken, platform = "android", provider, deviceId = "" } = req.body;
      const actualToken = token || pushToken;

      if (!actualToken) {
        return res.status(400).json({ success: false, error: "Push token is required" });
      }

      const resolvedProvider = provider || (
        actualToken.startsWith("ExponentPushToken") || actualToken.startsWith("ExpoPushToken")
          ? "expo"
          : "fcm"
      );

      console.log(`📱 Registering push token`);
      console.log(`   👤 User: ${userId} (${req.user.email || ""})`);
      console.log(`   🔑 Provider: ${resolvedProvider} | Platform: ${platform}`);

      const savedToken = await notificationService.registerPushToken(
        userId,
        actualToken,
        platform,
        deviceId,
        resolvedProvider
      );

      console.log(`   ✅ Push token saved`);
      console.log(`   👤 User: ${userId}`);
      console.log(`   Active tokens: 1`);

      res.json({
        success: true,
        message: "Push token registered successfully",
        token: {
          _id: savedToken._id,
          provider: savedToken.provider,
          platform: savedToken.platform,
          isActive: savedToken.isActive,
          lastUsedAt: savedToken.lastUsedAt,
        },
      });
    } catch (err) {
      console.error("Error registering push token:", err);
      res.status(500).json({ success: false, error: "Failed to register push token" });
    }
  },

  // STEP 9 — GET /api/notifications/my-tokens (Diagnostic endpoint)
  async getMyTokens(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const tokens = await PushToken.find({ userId }).select("platform isActive lastUsedAt deviceId").lean();

      res.json({
        userId: userId.toString(),
        activeTokenCount: tokens.filter((t) => t.isActive).length,
        tokens: tokens.map((t) => ({
          platform: t.platform,
          isActive: t.isActive,
          deviceId: t.deviceId,
          lastUsedAt: t.lastUsedAt,
        })),
      });
    } catch (err) {
      console.error("Error retrieving user push tokens:", err);
      res.status(500).json({ success: false, error: "Failed to retrieve push tokens" });
    }
  },

  // STEP 3.3 — DELETE/POST /api/notifications/unregister-token
  async unregisterToken(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const token = req.body?.token || req.query?.token;

      if (!token) {
        return res.status(400).json({ success: false, error: "Push token is required to unregister" });
      }

      const result = await notificationService.unregisterPushToken(userId, token);

      if (!result) {
        return res.status(404).json({ success: false, error: "Token not found or not owned by user" });
      }

      res.json({
        success: true,
        message: "Push token deactivated successfully",
      });
    } catch (err) {
      console.error("Error deactivating push token:", err);
      res.status(500).json({ success: false, error: "Failed to deactivate push token" });
    }
  },

  // STEP 8 — POST /api/notifications/test (Development / test endpoint)
  async testNotification(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const {
        title = "OSCPETS Test 🔔",
        message = "Notification system is working across MongoDB, Socket.io, and FCM!",
        type = "SYSTEM_ALERT",
        category = "system",
      } = req.body;

      const notification = await notificationService.sendToUser({
        userId,
        type,
        category,
        title,
        message,
        channels: ["in-app", "socket", "push"],
      });

      if (!notification) {
        return res.status(500).json({
          success: false,
          error: "Failed to create test notification. Check user existence and preferences.",
        });
      }

      // Check active tokens for reporting
      const activeTokens = await PushToken.find({ userId, isActive: true }).select("token platform").lean();

      res.json({
        success: true,
        message: "Test notification dispatched successfully",
        notification,
        pushDelivery: notification._pushResults || null,
        dispatchedChannels: {
          mongodb: true,
          socket: true,
          activeTokensCount: activeTokens.length,
          activeTokens: activeTokens.map((t) => ({
            platform: t.platform,
            token: t.token.slice(0, 8) + "..." + t.token.slice(-8),
          })),
        },
      });
    } catch (err) {
      console.error("Error in test notification endpoint:", err);
      res.status(500).json({ success: false, error: "Failed to dispatch test notification" });
    }
  },

  // GET /api/notifications/preferences
  async getPreferences(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const preferences = await notificationService.getPreferences(userId);
      res.json({ success: true, preferences });
    } catch (err) {
      console.error("Error fetching preferences:", err);
      res.status(500).json({ success: false, error: "Failed to fetch preferences" });
    }
  },

  // PATCH /api/notifications/preferences
  async updatePreferences(req, res) {
    try {
      const userId = req.user._id || req.user.id;
      const user = await notificationService.updatePreferences(userId, req.body);
      res.json({
        success: true,
        message: "Preferences updated",
        preferences: user?.notificationPreferences,
      });
    } catch (err) {
      console.error("Error updating preferences:", err);
      res.status(500).json({ success: false, error: "Failed to update preferences" });
    }
  },
};

module.exports = notificationController;
