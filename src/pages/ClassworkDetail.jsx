import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "./DashboardLayout";

export default function ClassworkDetail() {
  const { classworkId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [cw, setCw] = useState(null);
  const [grades, setGrades] = useState({});
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [answer, setAnswer] = useState("");

  const token = localStorage.getItem("token");

  const normalizeClassworkFromResponse = (resData) => {
    if (!resData) return null;
    return resData.classwork ? resData.classwork : resData;
  };

  const fetchClasswork = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `http://localhost:5000/api/classwork/detail/${classworkId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const classwork = normalizeClassworkFromResponse(res.data);
      setCw(classwork);

      // teacher: preload grades
      if (user?.role === "teacher" && classwork?.submissions) {
        const initialGrades = {};
        classwork.submissions.forEach((sub) => {
          if (sub && sub._id) initialGrades[sub._id] = sub.grade || "";
        });
        setGrades(initialGrades);
      }

      // student: prefill answer if exists
      if (user?.role === "student" && classwork?.submissions) {
        const mySub = classwork.submissions.find(
          (s) =>
            (s?.student?._id && String(s.student._id) === String(user._id)) ||
            String(s?.student) === String(user._id)
        );
        if (mySub) setAnswer(mySub.answer || "");
      }
    } catch (err) {
      console.error("Error fetching classwork:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasswork();
  }, [classworkId, token, user?._id]);

  const handleBack = () => {
    const from = location.state?.from;
    const classId = location.state?.classId;
    if (from === "classwork" && classId)
      navigate(`/class/${classId}?tab=classwork`);
    else if (classId) navigate(`/class/${classId}`);
    else navigate(-1);
  };

  // helper: get my submission
  const getMySubmission = () => {
    if (!cw?.submissions) return null;
    return cw.submissions.find(
      (s) =>
        (s?.student?._id && String(s.student._id) === String(user._id)) ||
        String(s?.student) === String(user._id)
    );
  };

  const mySubmission = user?.role === "student" ? getMySubmission() : null;
  const hasSubmitted =
    mySubmission && (mySubmission.file || mySubmission.answer) && mySubmission.submittedAt;

  // Parse due date
  const parseDueDate = (due) => {
    if (!due) return null;
    const dateObj = new Date(due);
    if (!isNaN(dateObj.getTime())) return dateObj;
    const parsed = Date.parse(due);
    return isNaN(parsed) ? null : new Date(parsed);
  };
  const dueDateObj = parseDueDate(cw?.dueDate);
  const isPastDue = dueDateObj ? new Date() > dueDateObj : false;

  // Student actions
  const handleFileChange = (e) => setFile(e.target.files[0]);
  const handleAnswerChange = (e) => setAnswer(e.target.value);

  const handleSubmitFile = async () => {
    if (!file && !answer.trim())
      return alert("Provide a file or write an answer first.");
    if (isPastDue) return alert("The due date has passed. You cannot submit.");

    const formData = new FormData();
    if (file) formData.append("file", file);
    if (answer) formData.append("answer", answer);

    try {
      const res = await axios.post(
        `http://localhost:5000/api/classwork/submit/${classworkId}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const updated = normalizeClassworkFromResponse(res.data);
      if (updated) setCw(updated);

      setFile(null);
      setAnswer("");
      alert(res.data?.message || "Submitted successfully!");
    } catch (err) {
      console.error("Error submitting file:", err);
      alert(err.response?.data?.message || "Error submitting file.");
    }
  };

  const handleUnsubmit = async () => {
    if (isPastDue) return alert("The due date has passed. You cannot unsubmit.");

    try {
      const res = await axios.delete(
        `http://localhost:5000/api/classwork/unsubmit/${classworkId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updated = normalizeClassworkFromResponse(res.data);
      if (updated) setCw(updated);
      alert(res.data?.message || "Submission removed!");
    } catch (err) {
      console.error("Error unsubmitting:", err);
      alert(err.response?.data?.message || "Error unsubmitting file.");
    }
  };

  // Teacher grade handling
  const handleGradeChange = (submissionId, value) => {
    setGrades((prev) => ({ ...prev, [submissionId]: value }));
  };

  const handleSaveGrades = async () => {
    try {
      const updates = Object.keys(grades).filter((id) => !!id);
      for (const subId of updates) {
        const res = await axios.put(
          `http://localhost:5000/api/classwork/grade/${subId}`,
          { grade: grades[subId] },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const updated = normalizeClassworkFromResponse(res.data);
        if (updated) setCw(updated);
      }
      alert("Grades saved!");
    } catch (err) {
      console.error("Error saving grades:", err);
      alert(err.response?.data?.message || "Error saving grades");
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!cw) return <p>Classwork not found.</p>;

  return (
    <DashboardLayout role={user?.role}>
      <div className="p-6 max-w-5xl mx-auto space-y-8">
        <button
          onClick={handleBack}
          className="mb-4 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          ← Back
        </button>

        {/* Classwork Info */}
        <div className="bg-white shadow rounded-xl p-6">
          <h1 className="text-3xl font-bold mb-2">{cw.title}</h1>
          {cw.instructions && <p className="mb-4 text-gray-700">{cw.instructions}</p>}
          {dueDateObj && (
            <p className={`mb-4 font-medium ${isPastDue ? "text-red-600" : "text-gray-600"}`}>
              Due: {dueDateObj.toLocaleString()}
            </p>
          )}
          {cw.attachments?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {cw.attachments.map((fileObj, idx) => {
                const filePath = typeof fileObj === "string" ? fileObj : fileObj.filePath;
                const fileName = typeof fileObj === "string"
                  ? fileObj.split("/").pop()
                  : fileObj.originalName;
                return (
                  <a
                    key={idx}
                    href={`http://localhost:5000${filePath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm hover:bg-indigo-200"
                  >
                    {fileName}
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Student View */}
        {user.role === "student" && (
          <div className="bg-white shadow rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-4">Submit Your Work</h2>

            {isPastDue ? (
              <p className="text-red-600">
                The due date has passed. You can't submit or unsubmit.
              </p>
            ) : hasSubmitted ? (
              <div>
                <p className="text-green-600 mb-2">You have already submitted.</p>
                <button
                  onClick={handleUnsubmit}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Unsubmit
                </button>
              </div>
            ) : (
              <div>
                <textarea
                  value={answer}
                  onChange={handleAnswerChange}
                  placeholder="Type your answer..."
                  className="w-full border rounded p-2 mb-2"
                />
                <input type="file" onChange={handleFileChange} className="mb-2" />
                <br />
                <button
                  onClick={handleSubmitFile}
                  className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                >
                  Submit
                </button>
              </div>
            )}
          </div>
        )}

        {/* Teacher View */}
        {user.role === "teacher" && (
          <div className="bg-white shadow rounded-xl p-6">
            <h2 className="text-2xl font-semibold mb-4">Student Submissions</h2>

            {!cw.submissions?.length ? (
              <p className="text-gray-500">No submissions yet.</p>
            ) : (
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {cw.submissions.map((sub, idx) => {
                  const studentObj = sub?.student?._id ? sub.student : sub.student;
                  const studentName =
                    (studentObj?.fullName && studentObj.fullName.trim()) ||
                    (studentObj?.name && studentObj.name.trim()) ||
                    (studentObj?.email && studentObj.email.split("@")[0]) ||
                    "Unnamed Student";

                  const isRealSubmission = !!sub._id;

                  return (
                    <div
                      key={sub?._id || `placeholder-${idx}`}
                      className="border p-4 rounded-lg bg-gray-50 flex flex-col md:flex-row md:justify-between items-start md:items-center"
                    >
                      <div className="flex items-start gap-4">
                        <img
                          src={
                            studentObj?.profileImage
                              ? `http://localhost:5000${studentObj.profileImage}`
                              : "/default-avatar.png"
                          }
                          alt={studentName}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-semibold">{studentName}</p>
                          {sub.answer ? (
                            <p className="text-gray-700 mt-1 whitespace-pre-line">{sub.answer}</p>
                          ) : (
                            <p className="text-sm text-gray-400 mt-1">No answer submitted</p>
                          )}
                          {sub.file && (
                            <a
                              href={`http://localhost:5000${sub.file.filePath || sub.file}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-600 hover:underline text-sm block mt-1"
                            >
                              📄 {sub.file.originalName || (sub.file.filePath || sub.file).split("/").pop()}
                            </a>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {sub.submittedAt ? `Submitted: ${new Date(sub.submittedAt).toLocaleString()}` : "Not submitted"}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            Grade: {sub.grade || "Not graded yet"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 md:mt-0">
                        <input
                          type="number"
                          value={
                            isRealSubmission && grades[sub._id] !== undefined
                              ? grades[sub._id]
                              : sub.grade || ""
                          }
                          onChange={(e) =>
                            isRealSubmission && handleGradeChange(sub._id, e.target.value)
                          }
                          className={`border rounded px-2 py-1 w-24 ${!isRealSubmission ? "bg-gray-100 cursor-not-allowed" : ""}`}
                          placeholder="Grade"
                          disabled={!isRealSubmission}
                        />
                        <span className="text-gray-600">/ {cw.points || 100}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {cw.submissions?.some((s) => !!s._id) && (
              <button
                onClick={handleSaveGrades}
                className="mt-6 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Save Grades
              </button>
            )}
          </div>
        )}

        {/* Student summary */}
        {user.role === "student" && (
          <div className="bg-white shadow rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-4">Your Submission</h2>
            {!hasSubmitted ? (
              <p className="text-gray-500">You haven't submitted yet.</p>
            ) : (
              <div>
                {mySubmission.answer && <p className="text-gray-700 whitespace-pre-line">{mySubmission.answer}</p>}
                {mySubmission.file && (
                  <a
                    href={`http://localhost:5000${mySubmission.file.filePath || mySubmission.file}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline block mt-2"
                  >
                    📄 {mySubmission.file.originalName || (mySubmission.file.filePath || mySubmission.file).split("/").pop()}
                  </a>
                )}
                <p className="text-sm text-gray-500 mt-2">
                  {mySubmission.submittedAt ? `Submitted: ${new Date(mySubmission.submittedAt).toLocaleString()}` : "Not submitted"}
                </p>
                <p className="text-sm text-gray-700 mt-2">
                  Grade: {mySubmission.grade || "Not graded yet"}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
