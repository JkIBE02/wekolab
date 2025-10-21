// quizController.js - Updated version
const Quiz = require('../models/Quiz');
const ClassworkModel = require('../models/classworkModel');
const Class = require('../models/Class');

// Create Quiz/Exam
exports.createQuiz = async (req, res) => {
  try {
    const {
      classId,
      title,
      description,
      questions,
      duration,
      dueDate,
      totalPoints,
      type // 'quiz' or 'exam'
    } = req.body;

    // Validate required fields
    if (!classId || !title || !questions || !type) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Verify class exists and user is the teacher
    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    if (classDoc.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the class teacher can create quizzes'
      });
    }

    // Create the quiz
    const quiz = new Quiz({
      class: classId,
      title,
      description,
      questions,
      duration,
      dueDate,
      totalPoints,
      type,
      createdBy: req.user._id
    });

    await quiz.save();

    // **CRITICAL FIX**: Create corresponding Classwork entry
    const classwork = new ClassworkModel({
      class: classId,
      title,
      description,
      type: type, // 'quiz' or 'exam'
      dueDate,
      totalPoints,
      quiz: quiz._id, // Reference to the quiz
      createdBy: req.user._id
    });

    await classwork.save();

    // Update the class with the new classwork
    await Class.findByIdAndUpdate(
      classId,
      { $push: { classworks: classwork._id } }
    );

    res.status(201).json({
      success: true,
      message: `${type === 'exam' ? 'Exam' : 'Quiz'} created successfully!`,
      data: {
        quiz,
        classwork
      }
    });

  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create quiz',
      error: error.message
    });
  }
};

// Get all quizzes for a class
exports.getClassQuizzes = async (req, res) => {
  try {
    const { classId } = req.params;

    const quizzes = await Quiz.find({ class: classId })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: quizzes
    });

  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
      error: error.message
    });
  }
};

// Get single quiz
exports.getQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId)
      .populate('createdBy', 'name email')
      .populate('class', 'name code');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    res.status(200).json({
      success: true,
      data: quiz
    });

  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz',
      error: error.message
    });
  }
};

// Update quiz
exports.updateQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const updates = req.body;

    const quiz = await Quiz.findById(quizId);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if user is authorized
    if (quiz.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this quiz'
      });
    }

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      quizId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    // Also update the corresponding classwork
    await ClassworkModel.findOneAndUpdate(
      { quiz: quizId },
      { 
        $set: {
          title: updates.title,
          description: updates.description,
          dueDate: updates.dueDate,
          totalPoints: updates.totalPoints
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      data: updatedQuiz
    });

  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update quiz',
      error: error.message
    });
  }
};

// Delete quiz
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check authorization
    if (quiz.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this quiz'
      });
    }

    // Delete the quiz
    await Quiz.findByIdAndDelete(quizId);

    // Delete the corresponding classwork
    const classwork = await ClassworkModel.findOneAndDelete({ quiz: quizId });

    // Remove from class
    if (classwork) {
      await Class.findByIdAndUpdate(
        quiz.class,
        { $pull: { classworks: classwork._id } }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete quiz',
      error: error.message
    });
  }
};