const axios = require("axios");
const Notification = require("../models/Notification");
const PushToken = require("../models/PushToken");
const User = require("../models/User");
const { createTransporter } = require("../config/mail");

// Reference to Socket.io instance
let socketIo = null;

const setSocketIo = (io) => {
  socketIo = io;
};

const getSocketIo = () => socketIo;

/**
 * Mapping of notification categories to user preference keys
 */
const CATEGORY_PREFERENCE_MAP = {
  order: "orderNotifications",
  appointment: "appointmentNotifications",
  consultation: "meetingReminders",
  message: "messageNotifications",
  adoption: "adoptionNotifications",
  breeding: "breedingNotifications",
  system: null, // system notifications cannot be disabled
};

/**
 * Sends an Expo Push Notification to a list of push tokens safely
 */
const sendExpoPushNotification = async (pushTokens, { title, message, data }) => {
  if (!pushTokens || pushTokens.length === 0) return;

  const validTokens = pushTokens.filter((token) =>
    typeof token === "string" && (token.startsWith("ExponentPushToken") || token.startsWith("ExpoPushToken"))
  );

  if (validTokens.length === 0) return;

  const messages = validTokens.map((to) => ({
    to,
    sound: "default",
    title,
    body: message,
    data: data || {},
    priority: "high",
  }));

  try {
    await axios.post("https://exp.host/--/api/v2/push/send", messages, {
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      timeout: 5000,
    });
  } catch (error) {
    console.warn("⚠️ Expo Push Notification error (non-fatal):", error.message);
  }
};

/**
 * Sends an Email Notification using Nodemailer safely
 */
const sendEmailNotification = async (recipientEmail, { title, message, metadata }) => {
  if (!recipientEmail) return;

  try {
    const transporter = createTransporter();
    if (!transporter) return;

    await transporter.sendMail({
      from: `"OSCPETS" <${process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@oscpets.com"}>`,
      to: recipientEmail,
      subject: `[OSCPETS] ${title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #FFFFFF;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h1 style="color: #0066FF; margin: 0; font-size: 24px;">OSCPETS</h1>
            <p style="color: #64748B; font-size: 13px; margin-top: 4px;">One Step Care For Pets</p>
          </div>
          <div style="background-color: #F8FAFC; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h2 style="color: #1E293B; font-size: 18px; margin-top: 0;">${title}</h2>
            <p style="color: #334155; font-size: 15px; line-height: 1.5;">${message}</p>
          </div>
          <div style="text-align: center; color: #94A3B8; font-size: 12px; margin-top: 24px; border-top: 1px solid #F1F5F9; padding-top: 16px;">
            <p style="margin: 0;">You received this because of your OSCPETS account settings.</p>
          </div>
        </div>
      `,
    });
  } catch (error) {
    console.warn("⚠️ Email Notification dispatch failed (non-fatal):", error.message);
  }
};

/**
 * Central Notification Service
 */
const notificationService = {
  setSocketIo,
  getSocketIo,

  /**
   * Internal worker to dispatch a notification across DB, Socket.io, Push, and Email
   */
  async sendNotification({
    recipient,
    recipientRole = "user",
    type,
    category = "system",
    title,
    message,
    referenceId = null,
    referenceType = null,
    metadata = {},
    priority = "normal",
    channels = ["in-app", "socket", "push"],
    scheduledFor = null,
  }) {
    try {
      if (!recipient) {
        console.warn("⚠️ Notification skipped: No recipient provided.");
        return null;
      }

      // Check recipient user preferences
      const user = await User.findById(recipient).select("email notificationPreferences pushToken role").lean();
      if (!user) {
        console.warn(`⚠️ Notification skipped: Recipient user ${recipient} not found.`);
        return null;
      }

      const prefs = user.notificationPreferences || {};
      const prefKey = CATEGORY_PREFERENCE_MAP[category];

      // If user turned off this specific category, skip
      if (prefKey && prefs[prefKey] === false) {
        return null;
      }

      // 1. Create DB Record
      const notification = await Notification.create({
        recipient,
        recipientRole: recipientRole || user.role || "user",
        type,
        category,
        title,
        message,
        referenceId,
        referenceType,
        metadata,
        priority,
        channels,
        scheduledFor,
        sentAt: new Date(),
      });

      // 2. Realtime Dispatch via Socket.io
      const io = socketIo;
      if (io && channels.includes("socket")) {
        const payload = notification.toObject ? notification.toObject() : notification;
        io.to(`user:${recipient.toString()}`).emit("notification:new", payload);
        if (recipientRole) {
          io.to(`role:${recipientRole}`).emit("notification:role", payload);
        }
      }

      // 3. Mobile/Web Push Dispatch
      if (channels.includes("push") && prefs.pushNotifications !== false) {
        const tokensDocs = await PushToken.find({ userId: recipient, isActive: true }).select("token").lean();
        const tokens = tokensDocs.map((t) => t.token);
        if (user.pushToken && !tokens.includes(user.pushToken)) {
          tokens.push(user.pushToken);
        }

        if (tokens.length > 0) {
          sendExpoPushNotification(tokens, {
            title,
            message,
            data: {
              notificationId: notification._id.toString(),
              type,
              category,
              referenceId: referenceId ? referenceId.toString() : null,
              referenceType,
            },
          }).catch((err) => console.error("Push sending error:", err));
        }
      }

      // 4. Email Notification Dispatch (For high priority / designated events)
      const emailEvents = [
        "ORDER_PLACED",
        "ORDER_DELIVERED",
        "ORDER_CANCELLED",
        "APPOINTMENT_BOOKED",
        "APPOINTMENT_CANCELLED",
        "PRESCRIPTION_READY",
        "PAYMENT_SUCCESS",
      ];

      if (
        channels.includes("email") ||
        (emailEvents.includes(type) && prefs.emailNotifications !== false)
      ) {
        if (user.email) {
          sendEmailNotification(user.email, { title, message, metadata }).catch((err) =>
            console.error("Email sending error:", err)
          );
        }
      }

      return notification;
    } catch (err) {
      console.error("⚠️ Notification creation failed safely (non-fatal):", err.message);
      return null;
    }
  },

  /**
   * Convenience helper to send notification to a single user
   */
  async sendToUser(params) {
    return this.sendNotification({
      ...params,
      recipient: params.userId || params.recipient,
    });
  },

  /**
   * Send notification to all users having a specific role
   */
  async sendToRole({ role, ...params }) {
    try {
      const users = await User.find({ role }).select("_id").lean();
      if (!users || users.length === 0) return [];

      const promises = users.map((u) =>
        this.sendNotification({
          ...params,
          recipient: u._id,
          recipientRole: role,
        })
      );
      return await Promise.all(promises);
    } catch (error) {
      console.error(`⚠️ Error sending notification to role ${role}:`, error.message);
      return [];
    }
  },

  /**
   * Bulk notification creation
   */
  async sendBulkNotification(notificationsArray) {
    if (!Array.isArray(notificationsArray)) return [];
    const results = [];
    for (const item of notificationsArray) {
      const res = await this.sendNotification(item);
      if (res) results.push(res);
    }
    return results;
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId) {
    return await Notification.countDocuments({
      recipient: userId,
      isRead: false,
    });
  },

  /**
   * Fetch paginated notifications with filters
   */
  async getUserNotifications(userId, { page = 1, limit = 20, category = null, unreadOnly = false } = {}) {
    const query = { recipient: userId };
    if (category && category !== "all") {
      query.category = category;
    }
    if (unreadOnly === true || unreadOnly === "true") {
      query.isRead = false;
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Notification.countDocuments(query),
      this.getUnreadCount(userId),
    ]);

    return {
      notifications: items,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parsedLimit) || 1,
      unreadCount,
    };
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true },
      { new: true }
    );

    if (notification && socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:read", {
        notificationId: notification._id.toString(),
      });
    }

    return notification;
  },

  /**
   * Mark all user notifications as read
   */
  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true }
    );

    if (socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:read-all", {
        userId: userId.toString(),
      });
    }

    return result;
  },

  /**
   * Delete a single notification
   */
  async deleteNotification(notificationId, userId) {
    const result = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: userId,
    });

    if (result && socketIo) {
      socketIo.to(`user:${userId.toString()}`).emit("notification:deleted", {
        notificationId: result._id.toString(),
      });
    }

    return result;
  },

  /**
   * Delete all notifications for a user
   */
  async clearAllNotifications(userId) {
    return await Notification.deleteMany({ recipient: userId });
  },

  /**
   * Register or update a push token
   */
  async registerPushToken(userId, token, platform = "expo", deviceId = "") {
    if (!userId || !token) return null;
    return await PushToken.findOneAndUpdate(
      { userId, token },
      {
        platform,
        deviceId,
        isActive: true,
        lastUsedAt: new Date(),
      },
      { upsert: true, new: true }
    );
  },

  /**
   * Update user notification preferences
   */
  async updatePreferences(userId, preferences) {
    return await User.findByIdAndUpdate(
      userId,
      { $set: { notificationPreferences: preferences } },
      { new: true }
    ).select("notificationPreferences");
  },

  /**
   * Get user notification preferences
   */
  async getPreferences(userId) {
    const user = await User.findById(userId).select("notificationPreferences").lean();
    return user ? user.notificationPreferences || {} : {};
  },
};

module.exports = notificationService;
