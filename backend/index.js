// index.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Middleware
app.use(express.json());
app.use(cors());

// Ensure uploads folder exists
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

// Serve uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Store Socket.io instance on app to use in routers
app.set("io", io);

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oscpets";
mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Socket.io connection listener
io.on("connection", (socket) => {
  console.log("Client connected to socket:", socket.id);

  // Join video consultation room
  socket.on("join-room", ({ appointmentId, role, userId }) => {
    socket.join(appointmentId);
    console.log(`Socket ${socket.id} (${role}) joined room: ${appointmentId}`);
    
    // Notify others in room that a peer joined
    socket.to(appointmentId).emit("peer-joined", { socketId: socket.id, role, userId });
  });

  // Relay WebRTC signals (offer, answer, candidate)
  socket.on("webrtc-signal", ({ appointmentId, signalData }) => {
    socket.to(appointmentId).emit("webrtc-signal", { signalData, senderSocketId: socket.id });
  });

  // Relay chat messages
  socket.on("chat-message", ({ appointmentId, message }) => {
    socket.to(appointmentId).emit("chat-message", message);
  });

  // Live prescription typing updates
  socket.on("prescription-draft", ({ appointmentId, prescription }) => {
    socket.to(appointmentId).emit("prescription-draft", { prescription });
  });

  // End meeting for everyone in the room
  socket.on("end-meeting", ({ appointmentId }) => {
    socket.to(appointmentId).emit("meeting-ended");
    console.log(`Meeting in room ${appointmentId} ended by host`);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});


// Route Imports
const adminRoutes = require("./routes/adminRoutes");
const agentRoutes = require("./routes/agentRoutes");
const vetRoutes = require("./routes/vetRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const petRoutes = require("./routes/petRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const userRoutes = require("./routes/userRoutes");
const deliveryPartnerRoutes = require("./routes/deliveryPartnerRoutes");

// Mount Routes (backward-compatible with root-level requests)
app.use(adminRoutes);
app.use(agentRoutes);
app.use(vetRoutes);
app.use(vendorRoutes);
app.use(productRoutes);
app.use(orderRoutes);
app.use(petRoutes);
app.use(appointmentRoutes);
app.use(userRoutes);
app.use(deliveryPartnerRoutes);

// Start Server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
