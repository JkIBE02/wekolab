const express = require("express");
const multer = require("multer");
const path = require("path");
const Post = require("../models/Post");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// =====================
// Multer setup
// =====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "_")),
});
const upload = multer({ storage });

// =====================
// Create a post
// =====================
router.post("/:classId", authMiddleware, upload.array("attachments"), async (req, res) => {
  try {
    const { type, title, content } = req.body;

    if (!["announcement", "material"].includes(type)) {
      return res.status(400).json({ message: "Invalid post type for Stream" });
    }

    const newPost = new Post({
      classId: req.params.classId,
      teacher: req.user.id,
      type,
      title: title || "",
      content,
      attachments: req.files.map((file) => ({
        fileName: file.originalname,
        filePath: `/uploads/${file.filename}`,
        fileType: file.mimetype,
      })),
    });

    await newPost.save();
    res.status(201).json(newPost);
  } catch (err) {
    console.error("Error creating post:", err);
    res.status(500).json({ message: "Failed to create post" });
  }
});

// =====================
// Get posts for a class
// =====================
router.get("/:classId", authMiddleware, async (req, res) => {
  try {
    const posts = await Post.find({ classId: req.params.classId })
      .populate("teacher", "fullName profileImage")
      .populate("comments.user", "fullName profileImage")
      .sort({ createdAt: -1 });

    const formattedPosts = posts.map((post) => ({
      _id: post._id,
      type: post.type,
      title: post.title,
      content: post.content,
      attachments: post.attachments.map((a) => a.filePath),
      teacherId: post.teacher?._id,
      teacherName: post.teacher?.fullName,
      teacherAvatar: post.teacher?.profileImage,
      createdAt: post.createdAt,
      comments: post.comments.map((c) => ({
        _id: c._id,
        content: c.content,
        createdAt: c.createdAt,
        user: {
          _id: c.user?._id,
          fullName: c.user?.fullName,
          avatar: c.user?.profileImage,
        },
      })),
    }));

    res.json(formattedPosts);
  } catch (err) {
    console.error("Error fetching posts:", err);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
});

// =====================
// Edit a post
// =====================
router.put("/:postId", authMiddleware, async (req, res) => {
  try {
    const { title, content } = req.body;
    const post = await Post.findById(req.params.postId);

    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: "Not authorized" });
    }

    post.title = title ?? post.title;
    post.content = content ?? post.content;
    await post.save();

    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =====================
// Delete a post
// =====================
router.delete("/:postId", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    if (post.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: "Not authorized" });
    }

    await post.deleteOne();
    res.json({ message: "Post deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =====================
// Add a comment
// =====================
router.post("/:postId/comments", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Comment cannot be empty" });
    }

    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const newComment = { user: req.user.id, content };
    post.comments.push(newComment);
    await post.save();

    await post.populate("comments.user", "fullName profileImage");
    res.status(201).json(post.comments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =====================
// Edit a comment
// =====================
router.put("/:postId/comments/:commentId", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    // ✅ Allow comment owner OR post owner (teacher)
    if (
      comment.user.toString() !== req.user.id.toString() &&
      post.teacher.toString() !== req.user.id.toString()
    ) {
      return res.status(403).json({ error: "Not authorized" });
    }

    comment.content = content ?? comment.content;
    await post.save();

    res.json(comment);
  } catch (err) {
    console.error("Error updating comment:", err);
    res.status(500).json({ error: "Failed to update comment" });
  }
});

// =====================
// Delete a comment
// =====================
router.delete("/:postId/comments/:commentId", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    // ✅ Allow comment owner OR post owner (teacher)
    if (
      comment.user.toString() !== req.user.id.toString() &&
      post.teacher.toString() !== req.user.id.toString()
    ) {
      return res.status(403).json({ error: "Not authorized" });
    }

    comment.deleteOne(); // safer than remove()
    await post.save();

    res.json({ message: "Comment deleted successfully" });
  } catch (err) {
    console.error("Error deleting comment:", err);
    res.status(500).json({ error: "Failed to delete comment" });
  }
});

module.exports = router;
