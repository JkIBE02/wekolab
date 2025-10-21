import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { updateProfile } from "../services/user";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const { user, setUser, fetchUser } = useAuth();
  const [profile, setProfile] = useState(user || { fullName: "", profileImage: "" });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile(user);
    } else {
      fetchUser();
    }
  }, [user, fetchUser]);

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);

    if (selectedFile) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }
  };

  const handleSave = async () => {
    if (!profile.fullName.trim()) {
      alert("Name cannot be empty");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("fullName", profile.fullName);
      if (file) formData.append("profileImage", file);

      const res = await updateProfile(formData);
      const updatedUser = res.data.user || res.data;
      console.log("✅ Profile updated:", updatedUser);

      setProfile(updatedUser);
      setUser(updatedUser); // ✅ updates AuthContext + localStorage instantly

      setFile(null);
      setPreview(null);

      alert("✅ Profile updated!");
    } catch (err) {
      console.error("❌ Error updating profile:", err);
      alert("❌ Error updating profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

        <div className="bg-white p-6 rounded-2xl shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">Profile</h2>
          <div className="flex items-center gap-6">
            <img
              src={
                preview
                  ? preview
                  : profile.profileImage
                  ? `http://localhost:5000${profile.profileImage}`
                  : "https://via.placeholder.com/80"
              }
              alt="Avatar"
              className="w-20 h-20 rounded-full border object-cover"
            />

            <div className="flex-1 space-y-3">
              <div>
                <label className="block font-medium mb-1">Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={profile.fullName}
                  onChange={handleChange}
                  className="p-2 rounded border w-full"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Profile Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="p-2 border w-full"
                />
              </div>

              <button
                onClick={handleSave}
                disabled={loading}
                className={`mt-3 px-4 py-2 rounded-lg text-white ${
                  loading ? "bg-gray-400" : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
