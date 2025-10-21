// lms-backend/index.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http"); // ✅ Add this
const { Server } = require("socket.io"); // ✅ Add this
require("dotenv").config();

const app = express();
const server = http.createServer(app); // ✅ Add this

// ✅ Initialize Socket.io BEFORE routes
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ✅ Make io accessible to routes
app.set("io", io);

// Import routes
const authRoutes = require("./routes/authRoutes");
const classRoutes = require("./routes/classRoutes");
const postRoutes = require("./routes/postRoutes");
const userRoutes = require("./routes/userRoutes");
const classworkRoutes = require("./routes/classworkRoutes");
const quizRoutes = require("./routes/quizRoutes");
const invitationRoutes = require("./routes/invitationRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const messageRoutes = require("./routes/messageRoutes");
const adminRoutes = require("./routes/adminRoutes");
const supportRoutes = require("./routes/supportRoutes");

// Use routes
app.use("/api/auth", authRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);
app.use("/api/classwork", classworkRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/support", supportRoutes);

// ✅ Socket.io connection handling
const onlineUsers = new Map();
const userTyping = new Map();

io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  socket.on("user:online", (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit("users:online", Array.from(onlineUsers.keys()));
    console.log(`📡 User ${userId} is online`);
  });

  socket.on("join:conversation", (conversationId) => {
    socket.join(`conversation:${conversationId}`);
    console.log(`💬 Socket ${socket.id} joined conversation ${conversationId}`);
  });

  socket.on("leave:conversation", (conversationId) => {
    socket.leave(`conversation:${conversationId}`);
  });

  socket.on("typing:start", ({ conversationId, userId, userName }) => {
    if (!userTyping.has(conversationId)) {
      userTyping.set(conversationId, new Set());
    }
    userTyping.get(conversationId).add(userId);
    
    socket.to(`conversation:${conversationId}`).emit("user:typing", {
      userId,
      userName,
      isTyping: true
    });
  });

  socket.on("typing:stop", ({ conversationId, userId }) => {
    if (userTyping.has(conversationId)) {
      userTyping.get(conversationId).delete(userId);
      if (userTyping.get(conversationId).size === 0) {
        userTyping.delete(conversationId);
      }
    }
    
    socket.to(`conversation:${conversationId}`).emit("user:typing", {
      userId,
      isTyping: false
    });
  });

  socket.on("disconnect", () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        io.emit("users:online", Array.from(onlineUsers.keys()));
        console.log(`👋 User ${userId} disconnected`);
        break;
      }
    }
  });
});

// Test route
app.get("/", (req, res) => {
  res.json({ message: "Wekolab API is running" });
});

// MongoDB connection and server start
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    const PORT = process.env.PORT || 5000;
    // ✅ IMPORTANT: Use server.listen() not app.listen()
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`💬 Socket.io ready`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });