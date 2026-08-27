/**
 * OSCPETS V2 — Centralized Notification Service
 * Orchestrates MongoDB history, Socket.IO realtime delivery, and FCM push notifications.
 */

const mongoose = require("mongoose");
const Notification = require("../../models/Notification");
const PushToken = require("../../models/PushToken");
const User = require("../../models/User");
const { NOTIFICATION_EVENTS, NOTIFICATION_CATEGORIES } = require("./notification-events");
const { formatNotification } = require("./notification-templates");
const { sendMulticastPush, maskToken } = require("./firebase.service");
const { sendTemplateEmail, sendEmail } = require("./email.service");

// Socket.io instance reference
let socketIo = null;

const setSocketIo = (io) => {
  socketIo = io;
};

const getSocketIo = () => socketIo;

/**
 * Category preference mapping for user opt-in/opt-out
 */
const CATEGORY_PREFERENCE_MAP = {
  order: "orderNotifications",
  appointment: "appointmentNotifications",
  consultation: "meetingReminders",
  meeting: "meetingReminders",
  prescription: "appointmentNotifications",
  message: "messageNotifications",
  adoption: "adoptionNotifications",
  breeding: "breedingNotifications",
  delivery: "orderNotifications",
  payment: null, // Critical payment notifications are mandatory
  financial: null, // Critical financial notifications are mandatory
  system: null, // System alerts cannot be muted
};

/**
 * Resolves recipient to a User record
 */
const resolveUser = async (rawRecipient) => {
  if (!rawRecipient) return null;
  let targetId = rawRecipient._id || rawRecipient.userId || rawRecipient.id || rawRecipient;

  if (typeof targetId === "string" || targetId instanceof mongoose.Types.ObjectId) {
    const idStr = targetId.toString().trim();
    if (mongoose.Types.ObjectId.isValid(idStr)) {
      const user = await User.findById(idStr)
        .select("email firstName lastName notificationPreferences pushToken role")
        .lean();
      if (user) return { user, userId: user._id };

      // Check Vet collection
      try {
        const Vet = mongoose.model("Vet");
        const vet = await Vet.findById(idStr).select("email").lean();
        if (vet?.email) {
          const vetUser = await User.findOne({ email: vet.email.toLowerCase() })
            .select("email firstName lastName notificationPreferences pushToken role")
            .lean();
          if (vetUser) return { user: vetUser, userId: vetUser._id };
        }
      } catch (e) {}

      // Check Vendor collection
      try {
        const Vendor = mongoose.model("Vendor");
        const vendor = await Vendor.findById(idStr).select("email userId").lean();
        if (vendor?.userId) {
          const vendorUser = await User.findById(vendor.userId)
            .select("email firstName lastName notificationPreferences pushToken role")
            .lean();
          if (vendorUser) return { user: vendorUser, userId: vendorUser._id };
        }
        if (vendor?.email) {
          const vendorUser = await User.findOne({ email: vendor.email.toLowerCase() })
            .select("email firstName lastName notificationPreferences pushToken role")
            .lean();
          if (vendorUser) return { user: vendorUser, userId: vendorUser._id };
        }
      } catch (e) {}
    }

    // Check by email
    if (typeof targetId === "string" && targetId.includes("@")) {
      const user = await User.findOne({ email: targetId.toLowerCase().trim() })
        .select("email firstName lastName notificationPreferences pushToken role")
        .lean();
      if (user) return { user, userId: user._id };
    }
  }

  return null;
};

/**
 * Core multi-channel sender
 */
const sendToUser = async ({
  userId,
  type,
  title,
  message,
  data = {},
  category,
  priority = "normal",
  referenceId = null,
  referenceType = null,
  channels = ["in-app", "socket", "push", "email"],
}) => {
  try {
    const resolved = await resolveUser(userId);
    if (!resolved) {
      console.warn(`⚠️ Cannot send notification: recipient user not found for '${userId}'`);
      return null;
    }

    const { user, userId: targetUserId } = resolved;

    // Determine content from template if not provided explicitly
    let finalTitle = title;
    let finalMessage = message;
    let finalCategory = category;
    let finalRoute = data.route;

    if (!finalTitle || !finalMessage) {
      const formatted = formatNotification(type, data);
      finalTitle = finalTitle || formatted.title;
      finalMessage = finalMessage || formatted.message;
      finalCategory = finalCategory || formatted.category;
      finalRoute = finalRoute || formatted.route;
    }

    finalCategory = finalCategory || NOTIFICATION_CATEGORIES.SYSTEM;
    data.route = finalRoute;

    // Check user preference
    const prefKey = CATEGORY_PREFERENCE_MAP[finalCategory];
    if (prefKey && user.notificationPreferences && user.notificationPreferences[prefKey] === false) {
      console.log(`🔕 Notification [${type}] skipped for user ${targetUserId} due to category preference.`);
      return null;
    }

    // 1. Persist in MongoDB
    const notificationDoc = await Notification.create({
      recipient: targetUserId,
      recipientRole: user.role || "user",
      type: type || NOTIFICATION_EVENTS.SYSTEM_ALERT,
      category: finalCategory,
      title: finalTitle,
      message: finalMessage,
      referenceId: referenceId || (data.orderId || data.appointmentId || data.paymentId || null),
      referenceType: referenceType || (data.referenceType || (data.orderId ? "Order" : data.appointmentId ? "Appointment" : null)),
      metadata: data,
      priority,
      channels,
      deliveryStatus: {
        push: "PENDING",
        web: "PENDING",
        email: "PENDING",
        socket: "PENDING",
      },
      isRead: false,
    });

    const deliveryUpdates = {};

    // 2. Realtime WebSocket dispatch
    if (socketIo && channels.includes("socket")) {
      try {
        const room = `user:${targetUserId.toString()}`;
        socketIo.to(room).emit("notification", {
          _id: notificationDoc._id,
          type: notificationDoc.type,
          category: notificationDoc.category,
          title: notificationDoc.title,
          message: notificationDoc.message,
          referenceId: notificationDoc.referenceId,
          referenceType: notificationDoc.referenceType,
          metadata: notificationDoc.metadata,
          isRead: false,
          createdAt: notificationDoc.createdAt,
        });
        deliveryUpdates["deliveryStatus.socket"] = "SENT";
      } catch (wsErr) {
        deliveryUpdates["deliveryStatus.socket"] = "FAILED";
      }
    } else {
      deliveryUpdates["deliveryStatus.socket"] = "SKIPPED";
    }

    // 3. FCM Push Notification dispatch (Mobile + Web Push)
    if (channels.includes("push") && (!user.notificationPreferences || user.notificationPreferences.pushNotifications !== false)) {
      const targetObjId = mongoose.Types.ObjectId.isValid(targetUserId)
        ? new mongoose.Types.ObjectId(targetUserId)
        : targetUserId;

      const tokens = await PushToken.find({
        $or: [{ userId: targetObjId }, { userId: targetUserId.toString() }],
        isActive: true,
      }).select("token provider platform").lean();

      console.log(`   📱 Registered active push tokens: ${tokens.length} for user ${targetUserId}`);

      if (tokens.length > 0) {
        const tokenStrings = tokens.map((t) => t.token);
        sendMulticastPush({
          tokens: tokenStrings,
          title: finalTitle,
          message: finalMessage,
          data: {
            notificationId: notificationDoc._id.toString(),
            type: notificationDoc.type,
            ...data,
          },
          category: finalCategory,
          priority,
        })
          .then((res) => {
            Notification.findByIdAndUpdate(notificationDoc._id, {
              $set: {
                "deliveryStatus.push": res.success ? "SENT" : "FAILED",
                "deliveryStatus.web": res.success ? "SENT" : "FAILED",
              },
            }).catch(() => {});
          })
          .catch(() => {
            Notification.findByIdAndUpdate(notificationDoc._id, {
              $set: { "deliveryStatus.push": "FAILED", "deliveryStatus.web": "FAILED" },
            }).catch(() => {});
          });
      } else {
        deliveryUpdates["deliveryStatus.push"] = "SKIPPED";
        deliveryUpdates["deliveryStatus.web"] = "SKIPPED";
      }
    } else {
      deliveryUpdates["deliveryStatus.push"] = "SKIPPED";
      deliveryUpdates["deliveryStatus.web"] = "SKIPPED";
    }

    // 4. Transactional Email dispatch
    if (channels.includes("email") && user.email && (!user.notificationPreferences || user.notificationPreferences.emailNotifications !== false)) {
      sendTemplateEmail({
        to: user.email,
        eventType: type,
        data: {
          ...data,
          title: finalTitle,
          message: finalMessage,
          category: finalCategory,
          recipientName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
        },
        recipientName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
      })
        .then((emailRes) => {
          const finalEmailStatus = emailRes.emailStatus || (emailRes.success ? "SENT" : "FAILED");
          Notification.findByIdAndUpdate(notificationDoc._id, {
            $set: {
              emailStatus: finalEmailStatus,
              emailError: emailRes.error || null,
              "deliveryStatus.email": finalEmailStatus,
            },
          }).catch(() => {});
        })
        .catch((err) => {
          Notification.findByIdAndUpdate(notificationDoc._id, {
            $set: {
              emailStatus: "FAILED",
              emailError: err.message,
              "deliveryStatus.email": "FAILED",
            },
          }).catch(() => {});
        });
    } else {
      deliveryUpdates["emailStatus"] = "SKIPPED";
      deliveryUpdates["deliveryStatus.email"] = "SKIPPED";
    }

    if (Object.keys(deliveryUpdates).length > 0) {
      await Notification.findByIdAndUpdate(notificationDoc._id, { $set: deliveryUpdates });
    }

    console.log(`🔔 Multi-channel notification sent [${type}] to user ${targetUserId}`);
    return notificationDoc;
  } catch (error) {
    console.error("⚠️ Error in sendToUser:", error.message);
    return null;
  }
};

/**
 * Send notification to all active devices of a given role
 */
const sendToRole = async ({ role, type, title, message, data = {} }) => {
  try {
    const users = await User.find({ role, isActive: { $ne: false } }).select("_id").lean();
    console.log(`📢 Sending notification [${type}] to ${users.length} users with role '${role}'`);

    const promises = users.map((u) =>
      sendToUser({
        userId: u._id,
        type,
        title,
        message,
        data,
      })
    );

    return await Promise.all(promises);
  } catch (err) {
    console.error(`⚠️ Error sending notification to role '${role}':`, err.message);
    return [];
  }
};

/**
 * Direct push notification to explicit tokens
 */
const sendToDevices = async ({ tokens, title, message, data = {}, priority = "high" }) => {
  return await sendMulticastPush({
    tokens,
    title,
    message,
    data,
    priority,
  });
};

/**
 * Register or update device token
 */
const registerDeviceToken = async (userId, { token, platform = "web", provider = "fcm", deviceId = "" }) => {
  if (!token || typeof token !== "string" || token.trim().length < 10) {
    throw new Error("Invalid push token provided");
  }

  const cleanToken = token.trim();
  const validPlatform = ["android", "ios", "web", "expo"].includes(platform) ? platform : "android";
  const validProvider = ["fcm", "expo", "web"].includes(provider) ? provider : "fcm";

  // Upsert token
  const pushToken = await PushToken.findOneAndUpdate(
    { token: cleanToken },
    {
      userId,
      token: cleanToken,
      platform: validPlatform,
      provider: validProvider,
      deviceId: deviceId ? String(deviceId).trim() : "",
      isActive: true,
      lastUsedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  console.log(`📱 Push token registered for user ${userId} [${validPlatform} / ${maskToken(cleanToken)}]`);
  return pushToken;
};

/**
 * Deactivate / Unregister device token
 */
const unregisterDeviceToken = async (userId, token) => {
  if (!token) {
    await PushToken.updateMany({ userId }, { $set: { isActive: false } });
    return true;
  }

  const res = await PushToken.findOneAndUpdate(
    { token: token.trim(), userId },
    { $set: { isActive: false } }
  );
  return !!res;
};

/**
 * Fetch user notifications with pagination & category filter
 */
const getUserNotifications = async (userId, { page = 1, limit = 20, category, unreadOnly = false } = {}) => {
  const query = { recipient: userId };
  if (category && category !== "all") query.category = category;
  if (unreadOnly) query.isRead = false;

  const skip = (Number(page) - 1) * Number(limit);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Notification.countDocuments(query),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
    unreadCount,
  };
};

/**
 * Get unread notification count
 */
const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({ recipient: userId, isRead: false });
};

/**
 * Mark a single notification as read
 */
const markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
};

/**
 * Delete a notification
 */
const deleteNotification = async (notificationId, userId) => {
  return await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });
};

module.exports = {
  setSocketIo,
  getSocketIo,
  sendToUser,
  sendToRole,
  sendToDevices,
  sendEmail,
  sendTemplateEmail,
  sendNotification: sendToUser,
  sendMultichannelNotification: sendToUser,
  registerDeviceToken,
  unregisterDeviceToken,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  EVENTS: NOTIFICATION_EVENTS,
  CATEGORIES: NOTIFICATION_CATEGORIES,
};
