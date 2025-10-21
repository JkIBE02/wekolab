const express = require("express");
const multer = require("multer");
const path = require("path");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Multer config for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // make sure /uploads exists
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// ✅ Get current user profile
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Get a user by ID (for teacher info, etc.)
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("Error fetching user by ID:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Update profile (name + optional image)
router.put(
  "/update-profile",
  authMiddleware,
  upload.single("profileImage"),
  async (req, res) => {
    try {
      let user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: "User not found" });

      // Update fields
      if (req.body.fullName) user.fullName = req.body.fullName;
      if (req.file) user.profileImage = `/uploads/${req.file.filename}`;

      await user.save();

      // ✅ Fetch fresh updated user (without password)
      user = await User.findById(req.user.id).select("-password");

      res.json({
        success: true,
        user,
      });
    } catch (err) {
      console.error("Error updating profile:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

module.exports = router;
