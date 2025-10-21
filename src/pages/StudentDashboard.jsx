// src/pages/StudentDashboard.jsx
import { useState, useEffect } from "react";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import ClassCard from "../components/ClassCard";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  // Fetch all classes the student has joined
  const fetchStudentClasses = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/classes/student-classes",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setClasses(res.data);
    } catch (err) {
      console.error("Error fetching student classes:", err);
    }
  };

  useEffect(() => {
    fetchStudentClasses();
  }, []);

  // Handle join class
  const handleJoinClass = async () => {
    if (!classCode.trim()) return;
    setLoading(true);
    try {
      await axios.post(
        "http://localhost:5000/api/classes/join",
        { classCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowJoinModal(false);
      setClassCode("");
      fetchStudentClasses(); // refresh list
    } catch (err) {
      console.error("Join class failed:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to join class");
    } finally {
      setLoading(false);
    }
  };

  // Handle leave class
  const handleLeaveClass = async (classId) => {
    if (!window.confirm("Are you sure you want to leave this class?")) return;

    try {
      await axios.post(
        `http://localhost:5000/api/classes/${classId}/leave`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) => prev.filter((cls) => cls._id !== classId));
    } catch (err) {
      console.error("Error leaving class:", err);
      alert("Failed to leave class. Try again.");
    }
  };

  return (
    <DashboardLayout role="student" onAddClassClick={() => setShowJoinModal(true)}>
      <h2 className="text-2xl font-bold mb-6">My Classes</h2>

      {/* Class Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {classes.length === 0 ? (
  <p className="text-gray-500">
    No classes joined yet. Use the <b>Join Class</b> button.
  </p>
) : (
  classes.map((cls) => (
    <div key={cls._id} className={`${cls.archived ? "opacity-60" : ""}`}>
      {cls.archived && (
        <div className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-medium">
          📦 Archived - Read Only
        </div>
      )}
      <ClassCard
        key={cls._id}
        cls={cls}
        onRequestDelete={() => handleLeaveClass(cls._id)}
        archived={false}
        onClick={() => navigate(`/class/${cls._id}`)}
      />
    </div>
  ))
)}

      </div>

      {/* Join Class Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-96">
            <h3 className="text-xl font-bold mb-4">Join Class</h3>
            <input
              type="text"
              placeholder="Enter class code"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              className="w-full border rounded-lg p-2 mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowJoinModal(false)}
                className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleJoinClass}
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "Joining..." : "Join"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
