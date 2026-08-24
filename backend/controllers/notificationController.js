const notificationService = require("../services/notificationService");
const Notification = require("../models/Notification");

/**
 * Controller for managing user notifications and preferences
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

  // POST /api/notifications/push-token
  async registerPushToken(req, res) {
    try {
      const userId = req.user?._id || req.user?.id || req.body.userId;
      const { pushToken, token, platform = "expo", deviceId } = req.body;
      const actualToken = pushToken || token;

      if (!userId || !actualToken) {
        return res.status(400).json({ success: false, error: "User ID and Push Token required" });
      }

      await notificationService.registerPushToken(userId, actualToken, platform, deviceId);
      res.json({ success: true, message: "Push token registered successfully" });
    } catch (err) {
      console.error("Error registering push token:", err);
      res.status(500).json({ success: false, error: "Failed to register push token" });
    }
  },
};

module.exports = notificationController;
