// routes/messageRoutes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const Class = require("../models/Class");
const multer = require("multer");
const path = require("path");



// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/messages/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Get all conversations for a class
router.get("/:classId/conversations", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;
    
    // Verify user is in the class
    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });
    
    const isMember = cls.teacher.toString() === req.user.id ||
                     cls.teachers.some(t => t.toString() === req.user.id) ||
                     cls.students.some(s => s.toString() === req.user.id);
    
    if (!isMember) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const conversations = await Conversation.find({
      class: classId,
      participants: req.user.id
    })
      .populate("participants", "fullName profileImage")
      .populate("lastMessage")
      .populate("groupAdmin", "fullName")
      .sort({ lastMessageAt: -1 });

    res.json(conversations);
  } catch (err) {
    console.error("Error fetching conversations:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Create or get 1-on-1 conversation
router.post("/:classId/conversation", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;
    const { recipientId } = req.body;

    // Check if both users are in the class
    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    const isUserInClass = cls.teacher.toString() === req.user.id ||
                          cls.teachers.some(t => t.toString() === req.user.id) ||
                          cls.students.some(s => s.toString() === req.user.id);

    const isRecipientInClass = cls.teacher.toString() === recipientId ||
                               cls.teachers.some(t => t.toString() === recipientId) ||
                               cls.students.some(s => s.toString() === recipientId);

    if (!isUserInClass || !isRecipientInClass) {
      return res.status(403).json({ message: "Users must be in the same class" });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      class: classId,
      isGroup: false,
      participants: { $all: [req.user.id, recipientId], $size: 2 }
    }).populate("participants", "fullName profileImage email");

    if (!conversation) {
      conversation = await Conversation.create({
        class: classId,
        participants: [req.user.id, recipientId],
        isGroup: false
      });
      await conversation.populate("participants", "fullName profileImage email");
    }

    res.json(conversation);
  } catch (err) {
    console.error("Error creating conversation:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Create group conversation
router.post("/:classId/group", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;
    const { groupName, participantIds } = req.body;

    if (!groupName || !participantIds || participantIds.length < 2) {
      return res.status(400).json({ message: "Group name and at least 2 participants required" });
    }

    // Verify all users are in the class
    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    const allParticipants = [req.user.id, ...participantIds];

    const conversation = await Conversation.create({
      class: classId,
      participants: allParticipants,
      isGroup: true,
      groupName,
      groupAdmin: req.user.id
    });

    await conversation.populate("participants", "fullName profileImage");
    await conversation.populate("groupAdmin", "fullName");

    res.json(conversation);
  } catch (err) {
    console.error("Error creating group:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get messages in a conversation
router.get("/conversation/:conversationId/messages", authMiddleware, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const messages = await Message.find({
      conversation: conversationId,
      deletedFor: { $ne: req.user.id }
    })
      .populate("sender", "fullName profileImage")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json(messages.reverse());
  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Send text message
router.post("/conversation/:conversationId/message", authMiddleware, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      content,
      messageType: "text"
    });

    await message.populate("sender", "fullName profileImage");

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    // ✅ Emit real-time event
    const io = req.app.get("io");
    io.to(`conversation:${conversationId}`).emit("message:new", message);

    res.json(message);
  } catch (err) {
    console.error("Error sending message:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Send file/image message
// Send file/image message
router.post("/conversation/:conversationId/file", authMiddleware, upload.single("file"), async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { messageType } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      messageType: messageType || "file",
      fileUrl: `/uploads/messages/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      content: req.body.caption || ""
    });

    await message.populate("sender", "fullName profileImage");

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    // ✅ Emit real-time event
    const io = req.app.get("io");
    io.to(`conversation:${conversationId}`).emit("message:new", message);

    res.json(message);
  } catch (err) {
    console.error("Error sending file:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Mark messages as read
router.post("/conversation/:conversationId/read", authMiddleware, async (req, res) => {
  try {
    const { conversationId } = req.params;

    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user.id },
        readBy: { $ne: req.user.id }
      },
      {
        $push: { readBy: req.user.id }
      }
    );

    res.json({ message: "Messages marked as read" });
  } catch (err) {
    console.error("Error marking as read:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get class members for messaging
router.get("/:classId/members", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;

    const cls = await Class.findById(classId)
      .populate("teacher", "fullName profileImage email")
      .populate("teachers", "fullName profileImage email")
      .populate("students", "fullName profileImage email");

    if (!cls) return res.status(404).json({ message: "Class not found" });

    const members = [
      cls.teacher,
      ...cls.teachers,
      ...cls.students
    ].filter(m => m._id.toString() !== req.user.id);

    res.json(members);
  } catch (err) {
    console.error("Error fetching members:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Add reaction to message
router.post("/message/:messageId/reaction", authMiddleware, async (req, res) => {
    try {
      const { messageId } = req.params;
      const { emoji } = req.body;
      const userId = req.user.id;
  
      const message = await Message.findById(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
  
      // Check if user already reacted with this emoji
      const existingReaction = message.reactions.find(
        r => r.user.toString() === userId && r.emoji === emoji
      );
  
      if (existingReaction) {
        // Remove reaction
        message.reactions = message.reactions.filter(
          r => !(r.user.toString() === userId && r.emoji === emoji)
        );
      } else {
        // Add reaction
        message.reactions.push({ user: userId, emoji });
      }
  
      await message.save();
      await message.populate("reactions.user", "fullName profileImage");
  
      // ✅ Emit real-time event
      const io = req.app.get("io");
      io.to(`conversation:${message.conversation}`).emit("message:reaction", {
        messageId: message._id,
        reactions: message.reactions
      });
  
      res.json(message);
    } catch (err) {
      console.error("Error adding reaction:", err);
      res.status(500).json({ message: "Server error" });
    }
  });
  
  // ✅ Send voice message
  router.post("/conversation/:conversationId/voice", authMiddleware, upload.single("audio"), async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { duration } = req.body;
  
      if (!req.file) {
        return res.status(400).json({ message: "No audio file uploaded" });
      }
  
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
  
      if (!conversation.participants.includes(req.user.id)) {
        return res.status(403).json({ message: "Not authorized" });
      }
  
      const message = await Message.create({
        conversation: conversationId,
        sender: req.user.id,
        messageType: "audio",
        fileUrl: `/uploads/messages/${req.file.filename}`,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        audioDuration: parseInt(duration) || 0
      });
  
      await message.populate("sender", "fullName profileImage");
  
      conversation.lastMessage = message._id;
      conversation.lastMessageAt = new Date();
      await conversation.save();
  
      // ✅ Emit real-time event
      const io = req.app.get("io");
      io.to(`conversation:${conversationId}`).emit("message:new", message);
  
      res.json(message);
    } catch (err) {
      console.error("Error sending voice message:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

module.exports = router;