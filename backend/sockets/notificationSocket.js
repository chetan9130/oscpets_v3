const notificationService = require("../services/notificationService");

/**
 * Initializes notification socket events on the global Socket.io instance
 */
const initNotificationSocket = (io) => {
  notificationService.setSocketIo(io);

  io.on("connection", (socket) => {
    // Client joins their personal notification room `user:{userId}`
    socket.on("join-user", ({ userId, role } = {}) => {
      if (userId) {
        const roomName = `user:${userId.toString()}`;
        socket.join(roomName);
        socket.userId = userId.toString();
        console.log(` Socket ${socket.id} joined personal notification room: ${roomName}`);
      }
      if (role) {
        const roleRoom = `role:${role}`;
        socket.join(roleRoom);
        socket.userRole = role;
      }
    });

    // Fallback authenticate event from socket clients
    socket.on("authenticate", ({ userId, role } = {}) => {
      if (userId) {
        socket.join(`user:${userId.toString()}`);
        socket.userId = userId.toString();
      }
      if (role) {
        socket.join(`role:${role}`);
        socket.userRole = role;
      }
    });

    // Client marks a notification as read via socket
    socket.on("notification:mark-read", async ({ notificationId, userId } = {}) => {
      try {
        const uId = userId || socket.userId;
        if (uId && notificationId) {
          await notificationService.markAsRead(notificationId, uId);
        }
      } catch (err) {
        console.error("Socket error on notification:mark-read:", err.message);
      }
    });

    // Client marks all notifications as read via socket
    socket.on("notification:mark-all-read", async ({ userId } = {}) => {
      try {
        const uId = userId || socket.userId;
        if (uId) {
          await notificationService.markAllAsRead(uId);
        }
      } catch (err) {
        console.error("Socket error on notification:mark-all-read:", err.message);
      }
    });
  });
};

module.exports = { initNotificationSocket };
