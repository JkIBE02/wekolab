const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Attendance = require("../models/Attendance");
const Class = require("../models/Class");

// Record attendance for a class
router.post("/:classId/record", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;
    const { date, records } = req.body;

    console.log("📥 Received attendance data:", { classId, date, records }); // Debug log

    // Check if user is teacher
    const cls = await Class.findById(classId);
    if (!cls) {
      return res.status(404).json({ message: "Class not found" });
    }

    const isTeacher = cls.teacher.toString() === req.user.id || 
                     cls.teachers.some(t => t.toString() === req.user.id);
    
    if (!isTeacher) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Validate date
    if (!date) {
      return res.status(400).json({ message: "Date is required" });
    }

    // Validate records
    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: "Records array is required" });
    }

    // Delete existing attendance for this date
    await Attendance.deleteMany({ class: classId, date: new Date(date) });

    // Create new attendance records
    const attendanceRecords = records.map(record => ({
      class: classId,
      student: record.student,
      date: new Date(date),
      status: record.status,
      recordedBy: req.user.id
    }));

    const savedRecords = await Attendance.insertMany(attendanceRecords);
    console.log("✅ Attendance saved:", savedRecords.length, "records"); // Debug log

    res.json({ 
      message: "Attendance recorded successfully",
      count: savedRecords.length
    });
  } catch (err) {
    console.error("❌ Error recording attendance:", err);
    res.status(500).json({ 
      message: "Server error",
      error: err.message 
    });
  }
});

// Get attendance for a specific date
router.get("/:classId/date/:date", authMiddleware, async (req, res) => {
  try {
    const { classId, date } = req.params;

    const records = await Attendance.find({ class: classId, date })
      .populate("student", "fullName profileImage");

    res.json({ records });
  } catch (err) {
    console.error("Error fetching attendance:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get student's own attendance
router.get("/:classId/my-attendance", authMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;

    const records = await Attendance.find({ 
      class: classId, 
      student: req.user.id 
    }).sort({ date: -1 });

    res.json({ records });
  } catch (err) {
    console.error("Error fetching my attendance:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get attendance for a date range
router.get("/:classId/range", authMiddleware, async (req, res) => {
    try {
      const { classId } = req.params;
      const { start, end } = req.query;
  
      const records = await Attendance.find({
        class: classId,
        date: {
          $gte: new Date(start),
          $lte: new Date(end)
        }
      }).populate("student", "fullName profileImage");
  
      res.json({ records });
    } catch (err) {
      console.error("Error fetching attendance range:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

module.exports = router;