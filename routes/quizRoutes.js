const express = require("express");
const router = express.Router();
const Quiz = require("../models/Quiz");
const QuizSubmission = require("../models/QuizSubmission");
const authMiddleware = require("../middleware/authMiddleware");

// -----------------------------
// CREATE QUIZ OR EXAM
// -----------------------------
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title, description, classId, questions, dueDate, isExam } = req.body;

    const newQuiz = await Quiz.create({
      title,
      description,
      classId,
      teacher: req.user.id,
      questions: questions || [],
      dueDate,
      isExam: isExam || false, // ✅ identifies exam or quiz
      createdAt: new Date(),
    });

    res.status(201).json(newQuiz);
  } catch (err) {
    res.status(500).json({ message: "Error creating quiz/exam", error: err.message });
  }
});

// -----------------------------
// GET SINGLE QUIZ OR EXAM DETAILS
// -----------------------------
router.get("/detail/:quizId", authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ message: "Error fetching quiz", error: err.message });
  }
});

// -----------------------------
// GET ALL QUIZZES FOR A CLASS (Teacher or Student View)
// -----------------------------
router.get("/class/:classId/quizzes", authMiddleware, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ classId: req.params.classId, isExam: false })
      .sort({ createdAt: -1 })
      .populate("teacher", "fullName email")
      .lean();
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ message: "Error fetching quizzes", error: err.message });
  }
});


// Get all quizzes for a class
router.get("/class/:classId/all", authMiddleware, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ classId: req.params.classId })
      .populate("createdBy", "fullName")
      .sort({ createdAt: -1 });

    // ✅ Ensure consistent format
    const formattedQuizzes = quizzes.map(quiz => ({
      _id: quiz._id,
      title: quiz.title,
      instructions: quiz.instructions || "",
      points: quiz.totalPoints || 0,
      dueDate: quiz.dueDate,
      classworkType: quiz.type || "quiz", // "quiz" or "exam"
      type: quiz.type,
      createdBy: quiz.createdBy,
      createdAt: quiz.createdAt,
      classId: quiz.classId,
      questions: quiz.questions
    }));

    res.json(formattedQuizzes);
  } catch (err) {
    console.error("Error fetching quizzes:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// -----------------------------
// GET ALL EXAMS FOR A CLASS
// -----------------------------
router.get("/class/:classId/exams", authMiddleware, async (req, res) => {
  try {
    const exams = await Quiz.find({ classId: req.params.classId, isExam: true })
      .sort({ createdAt: -1 })
      .populate("teacher", "fullName email")
      .lean();
    res.json(exams);
  } catch (err) {
    res.status(500).json({ message: "Error fetching exams", error: err.message });
  }
});

// -----------------------------
// SUBMIT QUIZ/EXAM ANSWERS (STUDENT)
// -----------------------------
router.post("/:quizId/submit", authMiddleware, async (req, res) => {
  try {
    const { answers } = req.body;
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    // Prevent multiple submissions
    const existing = await QuizSubmission.findOne({
      quiz: quiz._id,
      student: req.user.id,
    });
    if (existing) return res.status(400).json({ message: "Already submitted" });

    // Auto-grading logic
    let score = 0;
    quiz.questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) score += q.points || 1;
    });

    const submission = await QuizSubmission.create({
      quiz: quiz._id,
      student: req.user.id,
      answers,
      score,
      submittedAt: new Date(),
    });

    res.json({
      message: `${quiz.isExam ? "Exam" : "Quiz"} submitted successfully`,
      score,
      submissionId: submission._id,
    });
  } catch (err) {
    res.status(500).json({ message: "Error submitting quiz/exam", error: err.message });
  }
});

// -----------------------------
// GET SUBMISSIONS (Teacher View)
// -----------------------------
router.get("/:quizId/submissions", authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    if (quiz.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const submissions = await QuizSubmission.find({ quiz: quiz._id })
      .populate("student", "fullName email")
      .sort({ submittedAt: -1 })
      .lean();

    res.json({
      title: quiz.title,
      description: quiz.description,
      isExam: quiz.isExam,
      questions: quiz.questions,
      submissions,
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching submissions", error: err.message });
  }
});

// -----------------------------
// GET ALL QUIZZES + EXAMS FOR CLASS (used by Classwork tab)
// -----------------------------
router.get("/class/:classId/all", authMiddleware, async (req, res) => {
  try {
    const items = await Quiz.find({ classId: req.params.classId })
      .sort({ createdAt: -1 })
      .populate("teacher", "fullName email")
      .lean();

    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Error fetching all classwork", error: err.message });
  }
});

// -----------------------------
// DELETE QUIZ OR EXAM (Teacher Only)
// -----------------------------
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    // Check if current user is the quiz creator
    if (quiz.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to delete this quiz" });
    }

    await quiz.deleteOne();
    res.json({ message: `${quiz.isExam ? "Exam" : "Quiz"} deleted successfully` });
  } catch (err) {
    console.error("❌ Error deleting quiz:", err);
    res.status(500).json({ message: "Server error deleting quiz/exam", error: err.message });
  }
});

module.exports = router;
