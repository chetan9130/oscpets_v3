/**
 * OSCPETS V2 — Firebase Cloud Messaging (FCM) Push Service
 */

const { messaging } = require("../../config/firebase");
const PushToken = require("../../models/PushToken");

/**
 * Mask token string for safe logging
 */
const maskToken = (token) => {
  if (!token || typeof token !== "string") return "[invalid]";
  if (token.length <= 16) return token.slice(0, 4) + "..." + token.slice(-4);
  return token.slice(0, 8) + "..." + token.slice(-8);
};

/**
 * Deactivate invalid/unregistered tokens in MongoDB
 */
const deactivateTokens = async (invalidTokens = []) => {
  if (!invalidTokens.length) return;
  try {
    const result = await PushToken.updateMany(
      { token: { $in: invalidTokens } },
      { $set: { isActive: false, lastError: "Token deactivated by FCM error" } }
    );
    console.log(`🧹 Deactivated ${result.modifiedCount} invalid FCM push token(s).`);
  } catch (err) {
    console.error("⚠️ Error deactivating invalid push tokens:", err.message);
  }
};

/**
 * Send Multicast Push Notification to multiple device tokens via Firebase Admin SDK
 */
const sendMulticastPush = async ({
  tokens = [],
  title,
  message,
  data = {},
  category = "system",
  priority = "high",
}) => {
  if (!tokens || !tokens.length) {
    return { success: false, reason: "NO_TOKENS", sentCount: 0 };
  }

  if (!messaging) {
    console.warn("⚠️ Firebase Messaging not initialized on backend. Simulating push delivery.");
    return {
      success: true,
      simulated: true,
      sentCount: tokens.length,
    };
  }

  // Filter valid unique string tokens
  const cleanTokens = [...new Set(tokens.filter((t) => typeof t === "string" && t.trim().length > 10))];
  if (!cleanTokens.length) {
    return { success: false, reason: "NO_VALID_TOKENS", sentCount: 0 };
  }

  // Ensure all data attributes are string key-value pairs (FCM requirement)
  const stringData = {};
  Object.keys(data || {}).forEach((key) => {
    if (data[key] !== undefined && data[key] !== null) {
      stringData[key] = typeof data[key] === "object" ? JSON.stringify(data[key]) : String(data[key]);
    }
  });
  stringData.category = category;
  stringData.timestamp = String(Date.now());

  const fcmPayload = {
    tokens: cleanTokens,
    notification: {
      title: title || "OSCPETS Notification",
      body: message || "",
    },
    data: stringData,
    android: {
      priority: priority === "high" || priority === "urgent" ? "high" : "normal",
      notification: {
        channelId: "default",
        sound: "default",
        priority: priority === "high" || priority === "urgent" ? "high" : "default",
        clickAction: "FLUTTER_NOTIFICATION_CLICK",
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "default",
          badge: 1,
          contentAvailable: true,
        },
      },
    },
    webpush: {
      headers: {
        Urgency: priority === "high" || priority === "urgent" ? "high" : "normal",
      },
      notification: {
        title: title || "OSCPETS Notification",
        body: message || "",
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        requireInteraction: priority === "urgent",
      },
      fcmOptions: {
        link: data.route || data.url || "/myorders",
      },
    },
  };

  try {
    const response = await messaging.sendEachForMulticast(fcmPayload);
    const invalidTokens = [];

    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const errCode = resp.error?.code;
        const targetToken = cleanTokens[idx];
        if (
          errCode === "messaging/registration-token-not-registered" ||
          errCode === "messaging/invalid-registration-token" ||
          errCode === "messaging/invalid-argument"
        ) {
          invalidTokens.push(targetToken);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await deactivateTokens(invalidTokens);
    }

    console.log(`📱 FCM Multicast Result: ${response.successCount} sent, ${response.failureCount} failed.`);
    return {
      success: response.successCount > 0,
      sentCount: response.successCount,
      failedCount: response.failureCount,
    };
  } catch (error) {
    console.error("⚠️ FCM Multicast Error:", error.message);
    return {
      success: false,
      error: error.message,
      sentCount: 0,
    };
  }
};

module.exports = {
  sendMulticastPush,
  deactivateTokens,
  maskToken,
};
