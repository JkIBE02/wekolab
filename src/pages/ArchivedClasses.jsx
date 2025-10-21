import { useEffect, useState } from "react";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import ClassCard from "../components/ClassCard";
import DeleteConfirmModal from "../components/DeleteConfirmModal";

export default function ArchivedClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        // Try dedicated endpoint first
        try {
          const res = await axios.get("http://localhost:5000/api/classes/archived", {
            headers: { Authorization: `Bearer ${token}` },
          });
          setClasses(res.data);
        } catch {
          // Fallback: fetch all and filter
          const res = await axios.get("http://localhost:5000/api/classes/my-classes", {
            headers: { Authorization: `Bearer ${token}` },
          });
          setClasses(res.data.filter((c) => c.archived));
        }
      } catch (e) {
        console.error(e);
        setMessage({ text: "Error loading archived classes", type: "error" });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  const handleUnarchive = async (id) => {
    try {
      await axios.put(
        `http://localhost:5000/api/classes/${id}/unarchive`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) => prev.filter((c) => c._id !== id));
      showMessage("Class unarchived!");
    } catch (e) {
      console.error(e);
      showMessage("Error unarchiving class", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/classes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses((prev) => prev.filter((c) => c._id !== id));
      showMessage("Class deleted");
    } catch (e) {
      console.error(e);
      showMessage("Error deleting class", "error");
    }
  };

  return (
    <DashboardLayout role="teacher">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Archived Classes</h2>
      </div>

      {message && (
        <div
          className={`mb-4 px-4 py-2 rounded-lg text-white ${
            message.type === "error" ? "bg-red-500" : "bg-green-500"
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 justify-center">
            {classes.map((cls) => (
              <ClassCard
                key={cls._id}
                cls={{ ...cls, className: cls.name }}
                archived
                onUnarchive={handleUnarchive}
                onEdit={() => {}}
                onRequestDelete={(id, name) => setDeleteTarget({ id, name })}
              />
            ))}
          </div>
        </div>
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          title="Delete Class"
          message={
            <>
              Are you sure you want to delete <b>{deleteTarget.name}</b>?
            </>
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await handleDelete(deleteTarget.id);
            setDeleteTarget(null);
          }}
        />
      )}
    </DashboardLayout>
  );
}
