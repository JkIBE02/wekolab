import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ClassworkModal from "../components/ClassworkModal";

export default function ClassworkPage() {
  const [showDropdown, setShowDropdown] = useState(false);
  const [modalType, setModalType] = useState(null);
  const navigate = useNavigate();
  const { classId } = useParams();

  const handleSelect = (type) => {
    setShowDropdown(false);

    if (type === "Quiz") {
      navigate(`/class/${classId}/quiz/new`); // 🔹 go to QuizForm
    } else {
      setModalType(type); // open modal for Assignment/Material/Question
    }
  };

  const handleSubmit = (form) => {
    console.log("Form submitted:", modalType, form);
    setModalType(null);
  };

  return (
    <div className="p-4">
      <div className="relative inline-block">
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded"
          onClick={() => setShowDropdown(!showDropdown)}
        >
          Add Classwork
        </button>

        {showDropdown && (
          <div className="absolute left-0 mt-2 w-48 bg-white border rounded shadow-lg z-10">
            <button
              className="block w-full text-left px-4 py-2 hover:bg-gray-100"
              onClick={() => handleSelect("Assignment")}
            >
              Assignment
            </button>
            <button
              className="block w-full text-left px-4 py-2 hover:bg-gray-100"
              onClick={() => handleSelect("Quiz")}
            >
              Quiz
            </button>
            <button
              className="block w-full text-left px-4 py-2 hover:bg-gray-100"
              onClick={() => handleSelect("Exam")}
            >
              Exam
            </button>
          </div>
        )}
      </div>

      {modalType && (
        <ClassworkModal
          type={modalType}
          onClose={() => setModalType(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
