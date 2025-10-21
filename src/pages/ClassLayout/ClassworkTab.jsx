import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  FileQuestion,
  FileText,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

export default function ClassworkTab({
  classId,
  isClassTeacher,
  classworkList,
  quizzes,
  exams = [],
  showDropdown,
  setShowDropdown,
  setClassworkType,
  setShowClassworkForm,
  menuOpen,
  menusRef,
  openMenuFor,
  handleEditClick,
  handleDeleteClasswork,
}) {
  const navigate = useNavigate();

  const [showAssignments, setShowAssignments] = useState(true);
  const [showQuizzes, setShowQuizzes] = useState(true);
  const [showExams, setShowExams] = useState(true);

  const classworkTypes = ["assignment", "quiz", "exam"];

  return (
    <div className="font-sans">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2 text-gray-800">
          <ClipboardList className="w-7 h-7 text-blue-600" />
          Classwork
        </h2>

        {isClassTeacher && (
          <div className="relative inline-block">
            <button
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
              onClick={() => setShowDropdown((s) => !s)}
            >
              Add Classwork
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white border rounded shadow-lg z-50">
                {classworkTypes.map((type) => (
                  <button
                    key={type}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100 capitalize"
                    onClick={() => {
                      setShowDropdown(false);
                      if (type === "quiz") {
                        navigate(`/class/${classId}/quiz/new`);
                      } else if (type === "exam") {
                        navigate(`/class/${classId}/exam/new`);
                      } else {
                        setClassworkType(type);
                        setShowClassworkForm(true);
                      }
                    }}
                  >
                    {type}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ASSIGNMENTS Section */}
      <div className="mt-4">
        <button
          onClick={() => setShowAssignments(!showAssignments)}
          className="flex items-center gap-2 mb-2 font-semibold text-xl w-full text-left text-gray-800"
        >
          {showAssignments ? (
            <ChevronDown className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          )}
          <ClipboardList className="w-6 h-6 text-blue-600" />
          <span>Assignments</span>
        </button>

        {showAssignments && (
          <>
            {classworkList.length === 0 ? (
              <p className="text-gray-500 ml-8">No assignments yet.</p>
            ) : (
              classworkList.map((cw) => (
                <div
                  key={cw._id}
                  className="ml-8 mb-3 border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition bg-white relative cursor-pointer"
                  onClick={() =>
                    navigate(`/classwork/${cw._id}`, {
                      state: { from: "classwork", classId },
                    })
                  }
                >
                  {isClassTeacher && (
                    <div
                      className="absolute top-3 right-3"
                      ref={(el) => (menusRef.current[cw._id] = el)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openMenuFor(cw._id);
                        }}
                        className="p-1 rounded-full hover:bg-gray-100"
                      >
                        ⋮
                      </button>

                      {menuOpen === cw._id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-2 bg-white border rounded shadow p-2 space-y-2 w-36 z-50"
                        >
                          <button
                            onClick={(e) => handleEditClick(e, cw)}
                            className="block text-gray-700 hover:bg-gray-100 w-full text-left px-2 py-2 rounded-md text-sm"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={(e) => handleDeleteClasswork(e, cw)}
                            className="block text-red-600 hover:bg-red-50 w-full text-left px-2 py-2 rounded-md text-sm"
                          >
                            🗑 Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <h3 className="font-semibold text-lg text-gray-900">
                    {cw.title}
                  </h3>
                  {cw.instructions && (
                    <p className="text-sm text-gray-700 mt-1 leading-relaxed">
                      {cw.instructions}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-2 text-sm text-gray-600">
                    <p>
                      <span className="font-medium text-gray-800">
                        Total Points:
                      </span>{" "}
                      {cw.points ?? 0}
                    </p>
                    {cw.dueDate && (
                      <p className="text-red-500">
                        Due:{" "}
                        {new Date(cw.dueDate).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>

      {/* QUIZZES Section */}
      <div className="mt-6">
        <button
          onClick={() => setShowQuizzes(!showQuizzes)}
          className="flex items-center gap-2 mb-2 font-semibold text-xl w-full text-left text-gray-800"
        >
          {showQuizzes ? (
            <ChevronDown className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          )}
          <FileQuestion className="w-6 h-6 text-purple-600" />
          <span>Quizzes</span>
        </button>

        {showQuizzes && (
          <>
            {quizzes.length === 0 ? (
              <p className="text-gray-500 ml-8">No quizzes yet.</p>
            ) : (
              quizzes.map((quiz) => (
                <div
                  key={quiz._id}
                  className="ml-8 mb-3 border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition bg-white cursor-pointer relative"
                  onClick={() => navigate(`/class/${classId}/quiz/${quiz._id}`)}
                >
                  {isClassTeacher && (
                    <div
                      className="absolute top-3 right-3"
                      ref={(el) => (menusRef.current[quiz._id] = el)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openMenuFor(quiz._id);
                        }}
                        className="p-1 rounded-full hover:bg-gray-100"
                      >
                        ⋮
                      </button>

                      {menuOpen === quiz._id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-2 bg-white border rounded shadow p-2 space-y-2 w-36 z-50"
                        >
                          <button
                            onClick={(e) => handleEditClick(e, quiz)}
                            className="block text-gray-700 hover:bg-gray-100 w-full text-left px-2 py-2 rounded-md text-sm"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={(e) => handleDeleteClasswork(e, quiz)}
                            className="block text-red-600 hover:bg-red-50 w-full text-left px-2 py-2 rounded-md text-sm"
                          >
                            🗑 Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <h4 className="font-semibold text-lg text-gray-900">
                    {quiz.title}
                  </h4>
                  {quiz.description && (
                    <p className="text-sm text-gray-700 mt-1">
                      {quiz.description}
                    </p>
                  )}
                  {quiz.dueDate && (
                    <p className="text-xs text-red-500 mt-2">
                      Due:{" "}
                      {new Date(quiz.dueDate).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </div>

      {/* EXAMS Section */}
      <div className="mt-6">
        <button
          onClick={() => setShowExams(!showExams)}
          className="flex items-center gap-2 mb-2 font-semibold text-xl w-full text-left text-gray-800"
        >
          {showExams ? (
            <ChevronDown className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          )}
          <FileText className="w-6 h-6 text-green-600" />
          <span>Exams</span>
        </button>

        {showExams && (
          <>
            {exams.length === 0 ? (
              <p className="text-gray-500 ml-8">No exams yet.</p>
            ) : (
              exams.map((exam) => (
                <div
                  key={exam._id}
                  className="ml-8 mb-3 border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition bg-white cursor-pointer relative"
                  onClick={() => navigate(`/class/${classId}/exam/${exam._id}`)}
                >
                  <h4 className="font-semibold text-lg text-gray-900">
                    {exam.title}
                  </h4>
                  {exam.description && (
                    <p className="text-sm text-gray-700 mt-1">
                      {exam.description}
                    </p>
                  )}
                  {exam.dueDate && (
                    <p className="text-xs text-red-500 mt-2">
                      Due:{" "}
                      {new Date(exam.dueDate).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
