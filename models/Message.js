// models/Message.js
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  content: {
    type: String,
  },
  messageType: {
    type: String,
    enum: ["text", "image", "file", "audio"],
    default: "text"
  },
  fileUrl: String,
  fileName: String,
  fileSize: Number,
  audioDuration: Number, // for voice messages
  readBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    emoji: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }]
}, { timestamps: true });

module.exports = mongoose.model("Message", messageSchema);