// src/components/ClassCard.jsx
import { useState, useEffect, useRef } from "react";
import { MoreVertical } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ClassCard({
  cls,
  onEdit,
  onArchive,
  onRequestDelete,
  archived = false,
  onUnarchive,
  onLeave, // ✅ for students
}) {
  const { user } = useAuth(); 
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const teacherName = cls.teacherName || "Teacher";
  const initials = teacherName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      onClick={() => navigate(`/class/${cls._id}`)}
      className="mx-auto w-full max-w-[450px] bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-gray-200 overflow-hidden relative"
    >
      {/* Header */}
      <div
        className="relative h-44 p-6 rounded-t-2xl flex flex-col justify-end"
        style={{
          background: cls.backgroundImage
            ? `url(http://localhost:5000${cls.backgroundImage}) center/cover no-repeat`
            : "linear-gradient(to right, #4f46e5, #3b82f6)",
        }}
      >
        <div className="absolute inset-0 bg-black/25 rounded-t-2xl"></div>

        <div className="relative z-10">
          <h3 className="text-2xl font-semibold text-white truncate">
            {cls.name || "Class Title"}
          </h3>
          <p className="text-base text-indigo-100">{cls.subject || "Subject"}</p>

          {/* ✅ Show teacher name for students */}
          {user?.role === "student" && (
            <p className="text-sm text-gray-200 mt-1">
              Teacher: {teacherName}
            </p>
          )}
        </div>

        {/* Teacher Avatar / Initials (for students view) */}
        {user?.role === "student" && (
          <div className="absolute -bottom-10 left-6">
            <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-indigo-600 font-bold text-xl shadow-lg border-2 border-white overflow-hidden">
              {cls.teacherAvatar ? (
                <img
                  src={`http://localhost:5000${cls.teacherAvatar}`}
                  alt={teacherName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
          </div>
        )}

        {/* Dropdown Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          className="absolute right-4 top-4 text-white hover:text-gray-200 z-10"
          aria-label="menu"
        >
          <MoreVertical size={22} />
        </button>
      </div>

      {/* Dropdown Menu */}
      {menuOpen && (
        <div
          ref={menuRef}
          className="absolute right-4 top-16 bg-white border rounded-xl shadow-lg w-36 z-20 overflow-hidden"
        >
          {/* Teacher Options */}
          {user?.role === "teacher" && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onEdit?.(cls);
                }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
              >
                Edit
              </button>

              {!archived ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onArchive?.(cls._id);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-yellow-600 hover:bg-gray-100"
                >
                  Archive
                </button>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onUnarchive?.(cls._id);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-green-600 hover:bg-gray-100"
                >
                  Unarchive
                </button>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onRequestDelete?.(cls._id, cls.name);
                }}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
              >
                Delete
              </button>
            </>
          )}

          {/* Student Option */}
          {user?.role === "student" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onLeave?.(cls._id, cls.name);
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
            >
              Leave Class
            </button>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="px-6 pt-20 pb-4 text-sm text-gray-700 flex justify-between">
        <div>
          <p className="font-medium">Section</p>
          <p className="text-gray-600">{cls.section || "A"}</p>
        </div>
        <div className="text-right">
          <p className="font-medium">Room</p>
          <p className="text-gray-600">{cls.room || "101"}</p>
        </div>
      </div>
    </div>
  );
}

export default ClassCard;
