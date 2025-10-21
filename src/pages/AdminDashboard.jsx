import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";
import { 
  FiUsers, FiBookOpen, FiTrash2, FiRefreshCw, FiAlertCircle,
  FiSearch, FiPlus, FiEdit, FiCheck, FiX, FiDownload, FiActivity,
  FiLogOut
} from "react-icons/fi";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [recycleBin, setRecycleBin] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (activeTab === "users") fetchUsers();
    else if (activeTab === "classes") fetchClasses();
    else if (activeTab === "recycle") fetchRecycleBin();
    else if (activeTab === "tickets") fetchTickets();
    else if (activeTab === "activity") fetchActivityLogs();
  }, [activeTab]);

  const fetchDashboardStats = async () => {
    try {
      const res = await API.get("/admin/dashboard/stats");
      setStats(res.data.stats);
      setActivityLogs(res.data.recentActivity);
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/users");
      setUsers(res.data.users);
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/classes");
      setClasses(res.data.classes);
    } catch (err) {
      console.error("Error fetching classes:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecycleBin = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/recycle-bin");
      setRecycleBin(res.data);
    } catch (err) {
      console.error("Error fetching recycle bin:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/tickets");
      setTickets(res.data);
    } catch (err) {
      console.error("Error fetching tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityLogs = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/activity-logs");
      setActivityLogs(res.data.logs);
    } catch (err) {
      console.error("Error fetching activity logs:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      await API.delete(`/admin/users/${userId}`);
      alert("User deleted and moved to recycle bin");
      fetchUsers();
      fetchDashboardStats();
    } catch (err) {
      alert("Failed to delete user");
    }
  };

  const handleDeleteClass = async (classId) => {
    if (!confirm("Are you sure you want to delete this class?")) return;
    try {
      await API.delete(`/admin/classes/${classId}`);
      alert("Class deleted and moved to recycle bin");
      fetchClasses();
      fetchDashboardStats();
    } catch (err) {
      alert("Failed to delete class");
    }
  };

  const handleRestoreItem = async (itemId) => {
    try {
      await API.post(`/admin/recycle-bin/${itemId}/restore`);
      alert("Item restored successfully");
      fetchRecycleBin();
      fetchDashboardStats();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to restore item");
    }
  };

  const handlePermanentDelete = async (itemId) => {
    if (!confirm("Are you sure? This cannot be undone!")) return;
    try {
      await API.delete(`/admin/recycle-bin/${itemId}`);
      alert("Item permanently deleted");
      fetchRecycleBin();
    } catch (err) {
      alert("Failed to delete item");
    }
  };

  const tabs = [
    { key: "dashboard", label: "Dashboard", icon: <FiActivity /> },
    { key: "users", label: "Users", icon: <FiUsers /> },
    { key: "classes", label: "Classes", icon: <FiBookOpen /> },
    { key: "recycle", label: "Recycle Bin", icon: <FiTrash2 /> },
    { key: "tickets", label: "Support Tickets", icon: <FiAlertCircle /> },
    { key: "activity", label: "Activity Logs", icon: <FiActivity /> },
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md mb-6 p-6">
          <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage users, classes, and system settings</p>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition ${
                activeTab === tab.key
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "dashboard" && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <p className="text-gray-600 text-sm">Total Users</p>
                <p className="text-3xl font-bold text-indigo-600">{stats.totalUsers || 0}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {stats.totalTeachers || 0} Teachers • {stats.totalStudents || 0} Students
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <p className="text-gray-600 text-sm">Total Classes</p>
                <p className="text-3xl font-bold text-green-600">{stats.totalClasses || 0}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {stats.activeClasses || 0} Active • {stats.archivedClasses || 0} Archived
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <p className="text-gray-600 text-sm">Open Tickets</p>
                <p className="text-3xl font-bold text-orange-600">{stats.openTickets || 0}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <p className="text-gray-600 text-sm">Recycle Bin</p>
                <p className="text-3xl font-bold text-red-600">{stats.deletedItems || 0}</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {activityLogs.slice(0, 10).map((log, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded">
                    <div className="w-2 h-2 bg-indigo-600 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{log.user?.fullName || "System"}</span>
                        {" "}{log.action.toLowerCase().replace(/_/g, " ")}
                        {log.target && ` ${log.target}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">User Management</h3>
              <button
                onClick={() => setShowCreateUser(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                <FiPlus /> Add User
              </button>
            </div>

            <div className="mb-4">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border rounded-lg"
                />
              </div>
            </div>

            {loading ? (
              <p>Loading...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users
                      .filter(u => 
                        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.email.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((user) => (
                        <tr key={user._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={user.profileImage ? `http://localhost:5000${user.profileImage}` : "/default-avatar.png"}
                                alt={user.fullName}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                              <span className="font-medium">{user.fullName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                              user.role === 'teacher' ? 'bg-blue-100 text-blue-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button
                                onClick={() => setSelectedUser(user)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                              >
                                <FiEdit size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user._id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded"
                              >
                                <FiTrash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "classes" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold mb-4">Class Management</h3>
            
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {classes.map((cls) => (
                  <div key={cls._id} className="border rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-bold text-lg">{cls.name}</h4>
                        <p className="text-sm text-gray-600">{cls.subject}</p>
                      </div>
                      {cls.archived && (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded">
                          Archived
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1 mb-3">
                      <p>Teacher: {cls.teacher?.fullName}</p>
                      <p>Students: {cls.students?.length || 0}</p>
                      <p>Code: {cls.classCode}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteClass(cls._id)}
                      className="w-full px-4 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 transition flex items-center justify-center gap-2"
                    >
                      <FiTrash2 size={16} />
                      Delete Class
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "recycle" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Recycle Bin</h3>
              <p className="text-sm text-gray-600">
                Items will be permanently deleted after 30 days
              </p>
            </div>

            {loading ? (
              <p>Loading...</p>
            ) : recycleBin.length === 0 ? (
              <div className="text-center py-12">
                <FiTrash2 size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">Recycle bin is empty</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recycleBin.map((item) => (
                  <div key={item._id} className="border rounded-lg p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          item.itemType === 'user' ? 'bg-blue-100 text-blue-700' :
                          item.itemType === 'class' ? 'bg-green-100 text-green-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {item.itemType}
                        </span>
                        <span className="font-medium">
                          {item.itemType === 'user' ? item.itemData.fullName :
                           item.itemType === 'class' ? item.itemData.name :
                           'Unknown Item'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Deleted by {item.deletedBy?.fullName} on {new Date(item.deletedAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-red-500 mt-1">
                        Expires on {new Date(item.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {item.canRestore && (
                        <button
                          onClick={() => handleRestoreItem(item._id)}
                          className="px-4 py-2 bg-green-50 text-green-600 rounded hover:bg-green-100 flex items-center gap-2"
                        >
                          <FiRefreshCw size={16} />
                          Restore
                        </button>
                      )}
                      <button
                        onClick={() => handlePermanentDelete(item._id)}
                        className="px-4 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 flex items-center gap-2"
                      >
                        <FiTrash2 size={16} />
                        Permanent Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold mb-4">Support Tickets</h3>

            {loading ? (
              <p>Loading...</p>
            ) : tickets.length === 0 ? (
              <p className="text-center text-gray-500 py-12">No support tickets</p>
            ) : (
              <div className="space-y-3">
                {tickets.map((ticket) => (
                  <div key={ticket._id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold">{ticket.subject}</h4>
                        <p className="text-sm text-gray-600">From: {ticket.user?.fullName}</p>
                      </div>
                      <div className="flex gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          ticket.status === 'open' ? 'bg-yellow-100 text-yellow-700' :
                          ticket.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                          ticket.status === 'resolved' ? 'bg-green-100 text-green-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {ticket.status}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          ticket.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                          ticket.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                          ticket.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {ticket.priority}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 mb-3">{ticket.description}</p>
                    <p className="text-xs text-gray-500">
                      Category: {ticket.category} • Created: {new Date(ticket.createdAt).toLocaleString()}
                    </p>
                    {ticket.responses && ticket.responses.length > 0 && (
                      <div className="mt-3 border-t pt-3">
                        <p className="text-xs font-medium text-gray-600 mb-2">
                          {ticket.responses.length} Response(s)
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "activity" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Activity Logs</h3>
              <button
                onClick={fetchActivityLogs}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
              >
                <FiRefreshCw size={16} />
                Refresh
              </button>
            </div>

            {loading ? (
              <p>Loading...</p>
            ) : (
              <div className="space-y-2">
                {activityLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 border-l-4 border-indigo-500 bg-gray-50 rounded">
                    <div className="flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{log.user?.fullName || "System"}</span>
                        {" "}<span className="text-gray-600">{log.action.toLowerCase().replace(/_/g, " ")}</span>
                        {log.target && <span className="text-gray-600"> {log.target}</span>}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                      {log.details && (
                        <p className="text-xs text-gray-600 mt-1">
                          {JSON.stringify(log.details)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}