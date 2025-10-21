import { useState, useRef, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";

export default function QuizExamForm() {
  const { classId } = useParams();
  const location = useLocation();
  const formType = location.pathname.includes("/exam/") ? "exam" : "quiz";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([]);

  const questionsEndRef = useRef(null);

  useEffect(() => {
    questionsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [questions]);

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        question: "",
        type: "multiple-choice",
        points: 1,
        choices: ["", "", "", ""],
        correctAnswer: null,
      },
    ]);
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  };

  const addChoice = (qid) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid ? { ...q, choices: [...q.choices, ""] } : q
      )
    );
  };

  const removeChoice = (qid, index) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid
          ? { ...q, choices: q.choices.filter((_, i) => i !== index) }
          : q
      )
    );
  };

  const handleChoiceChange = (qid, index, value) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid
          ? {
              ...q,
              choices: q.choices.map((c, i) => (i === index ? value : c)),
            }
          : q
      )
    );
  };

  const setCorrectAnswer = (qid, index) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid ? { ...q, correctAnswer: index } : q
      )
    );
  };

  const removeQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log({
      type: formType,
      classId,
      title,
      description,
      questions,
    });
    alert(`${formType === "exam" ? "Exam" : "Quiz"} saved successfully!`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 relative">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4 capitalize">
          Create {formType === "exam" ? "Exam" : "Quiz"}
        </h1>

        <div className="mb-6 space-y-3">
          <input
            type="text"
            placeholder={`Enter ${formType === "exam" ? "Exam" : "Quiz"} Title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded p-3"
          />
          <textarea
            placeholder={`Enter ${formType === "exam" ? "Exam" : "Quiz"} Description`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border rounded p-3"
          />
        </div>

        {/* Questions Section */}
        {questions.map((q, qIndex) => (
          <div
            key={q.id}
            className="p-4 mb-4 border border-gray-200 rounded-lg bg-gray-50 relative"
          >
            <button
              onClick={() => removeQuestion(q.id)}
              className="absolute top-2 right-2 text-red-500 font-bold"
            >
              ✕
            </button>

            <h2 className="font-semibold mb-2">Question {qIndex + 1}</h2>

            <input
              type="text"
              placeholder="Enter question"
              value={q.question}
              onChange={(e) =>
                updateQuestion(q.id, "question", e.target.value)
              }
              className="w-full border p-2 rounded mb-3"
            />

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block font-medium text-sm text-gray-700">Type</label>
                <select
                  value={q.type}
                  onChange={(e) => updateQuestion(q.id, "type", e.target.value)}
                  className="w-full border rounded p-2"
                >
                  <option value="multiple-choice">Multiple Choice</option>
                  <option value="true-false">True or False</option>
                  <option value="identification">Identification</option>
                  <option value="essay">Essay</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-sm text-gray-700">Points</label>
                <input
                  type="number"
                  min="1"
                  value={q.points}
                  onChange={(e) =>
                    updateQuestion(q.id, "points", e.target.value)
                  }
                  className="w-full border rounded p-2"
                />
              </div>
            </div>

            {/* MULTIPLE CHOICE */}
            {q.type === "multiple-choice" && (
              <div className="space-y-2">
                {q.choices.map((choice, index) => (
                  <div
                    key={index}
                    className={`flex items-center gap-3 p-2 rounded ${
                      q.correctAnswer === index ? "bg-green-100" : "bg-white"
                    }`}
                  >
                    <span className="font-bold text-gray-700">
                      {String.fromCharCode(65 + index)}.
                    </span>
                    <input
                      type="text"
                      value={choice}
                      onChange={(e) =>
                        handleChoiceChange(q.id, index, e.target.value)
                      }
                      className="flex-1 border p-2 rounded"
                      placeholder={`Choice ${String.fromCharCode(65 + index)}`}
                    />
                    <button
                      onClick={() => setCorrectAnswer(q.id, index)}
                      className={`px-2 py-1 rounded text-sm ${
                        q.correctAnswer === index
                          ? "bg-green-600 text-white"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      Correct
                    </button>
                    <button
                      onClick={() => removeChoice(q.id, index)}
                      className="text-red-500 font-bold"
                    >
                      –
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => addChoice(q.id)}
                  className="text-blue-600 text-sm font-medium"
                >
                  + Add Choice
                </button>
              </div>
            )}

            {/* TRUE/FALSE */}
            {q.type === "true-false" && (
              <div className="mt-3">
                <label className="font-medium">Correct Answer</label>
                <select
                  value={q.correctAnswer || ""}
                  onChange={(e) =>
                    updateQuestion(q.id, "correctAnswer", e.target.value)
                  }
                  className="w-full border rounded p-2"
                >
                  <option value="">Select</option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              </div>
            )}

            {/* IDENTIFICATION */}
            {q.type === "identification" && (
              <div className="mt-3">
                <label className="font-medium">Correct Answer</label>
                <input
                  type="text"
                  value={q.correctAnswer || ""}
                  onChange={(e) =>
                    updateQuestion(q.id, "correctAnswer", e.target.value)
                  }
                  className="w-full border p-2 rounded"
                  placeholder="Enter correct answer"
                />
              </div>
            )}

            {/* ESSAY */}
            {q.type === "essay" && (
              <p className="text-gray-500 italic mt-3">
                This question type has no correct answer. Teachers will review manually.
              </p>
            )}
          </div>
        ))}

        <div ref={questionsEndRef}></div>
      </div>

      {/* Floating Bottom Bar */}
      <div className="fixed bottom-0 left-0 w-full bg-white shadow-lg flex justify-between items-center px-6 py-3 border-t">
        <button
          onClick={addQuestion}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
        >
          + Add Question
        </button>
        <button
          onClick={handleSubmit}
          className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
        >
          Save {formType === "exam" ? "Exam" : "Quiz"}
        </button>
      </div>
    </div>
  );
}
