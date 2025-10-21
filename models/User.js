// models/User.js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["teacher", "student"], default: "student" },
    profileImage: { type: String },
    grade: { type: Number, default: null },


    // For teachers: list of classes they created
    createdClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Class" }],

    // For students: list of classes they joined
    joinedClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Class" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
