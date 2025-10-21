import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import API from "../../api/axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { FiDownload, FiCalendar } from "react-icons/fi";

export default function AttendanceTab({ classId }) {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('today');
  const [myAttendance, setMyAttendance] = useState([]);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [allAttendanceData, setAllAttendanceData] = useState([]);

  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    if (isTeacher) {
      fetchStudents();
      fetchAttendanceForDate(selectedDate);
    } else {
      fetchMyAttendance();
    }
  }, [classId, selectedDate]);

  const fetchStudents = async () => {
    try {
      const res = await API.get(`/classes/${classId}/people`);
      setStudents(res.data.students || []);
    } catch (err) {
      console.error("Error fetching students:", err);
    }
  };

  const fetchAttendanceForDate = async (date) => {
    try {
      const res = await API.get(`/attendance/${classId}/date/${date}`);
      const attendanceMap = {};
      res.data.records.forEach(record => {
        attendanceMap[record.student] = record.status;
      });
      setAttendance(attendanceMap);
    } catch (err) {
      console.error("Error fetching attendance:", err);
    }
  };

  const fetchMyAttendance = async () => {
    try {
      const res = await API.get(`/attendance/${classId}/my-attendance`);
      setMyAttendance(res.data.records || []);
    } catch (err) {
      console.error("Error fetching my attendance:", err);
    }
  };

  const fetchAllAttendance = async () => {
    try {
      const res = await API.get(`/attendance/${classId}/range`, {
        params: { start: dateRange.start, end: dateRange.end }
      });
      setAllAttendanceData(res.data.records || []);
    } catch (err) {
      console.error("Error fetching all attendance:", err);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    setLoading(true);
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        student: studentId,
        status: status || 'absent'
      }));
  
      console.log("📤 Sending attendance:", { date: selectedDate, records }); // Debug
  
      const response = await API.post(`/attendance/${classId}/record`, {
        date: selectedDate,
        records
      });
  
      console.log("✅ Response:", response.data); // Debug
      alert("Attendance saved successfully!");
      
      // Optionally refresh the attendance data
      fetchAttendanceForDate(selectedDate);
    } catch (err) {
      console.error("❌ Error saving attendance:", err);
      console.error("Error details:", err.response?.data); // Debug
      alert(err.response?.data?.message || "Failed to save attendance. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const total = myAttendance.length;
    const present = myAttendance.filter(r => r.status === 'present').length;
    const late = myAttendance.filter(r => r.status === 'late').length;
    const absent = myAttendance.filter(r => r.status === 'absent').length;
    const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;
    
    return { total, present, late, absent, percentage };
  };

  const exportToPDF = async () => {
    await fetchAllAttendance();
    
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.text("Attendance Report", 14, 22);
    
    doc.setFontSize(11);
    doc.text(`Class: ${classId}`, 14, 32);
    doc.text(`Date Range: ${dateRange.start} to ${dateRange.end}`, 14, 38);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 44);

    if (isTeacher) {
      const tableData = students.map(student => {
        const studentRecords = allAttendanceData.filter(r => r.student === student._id);
        const present = studentRecords.filter(r => r.status === 'present').length;
        const late = studentRecords.filter(r => r.status === 'late').length;
        const absent = studentRecords.filter(r => r.status === 'absent').length;
        const total = studentRecords.length;
        const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;

        return [
          student.fullName,
          present,
          late,
          absent,
          total,
          `${percentage}%`
        ];
      });

      doc.autoTable({
        startY: 50,
        head: [['Student Name', 'Present', 'Late', 'Absent', 'Total', 'Attendance %']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229] }
      });
    } else {
      const stats = calculateStats();
      
      doc.autoTable({
        startY: 50,
        head: [['Status', 'Count']],
        body: [
          ['Total Days', stats.total],
          ['Present', stats.present],
          ['Late', stats.late],
          ['Absent', stats.absent],
          ['Attendance Rate', `${stats.percentage}%`]
        ],
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229] }
      });

      doc.autoTable({
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Date', 'Status']],
        body: myAttendance.map(record => [
          new Date(record.date).toLocaleDateString(),
          record.status.charAt(0).toUpperCase() + record.status.slice(1)
        ]),
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229] }
      });
    }

    doc.save(`attendance-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToCSV = async () => {
    await fetchAllAttendance();
    
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (isTeacher) {
      csvContent += "Student Name,Present,Late,Absent,Total,Attendance %\n";
      
      students.forEach(student => {
        const studentRecords = allAttendanceData.filter(r => r.student === student._id);
        const present = studentRecords.filter(r => r.status === 'present').length;
        const late = studentRecords.filter(r => r.status === 'late').length;
        const absent = studentRecords.filter(r => r.status === 'absent').length;
        const total = studentRecords.length;
        const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;

        csvContent += `${student.fullName},${present},${late},${absent},${total},${percentage}%\n`;
      });
    } else {
      csvContent += "Date,Status\n";
      myAttendance.forEach(record => {
        csvContent += `${new Date(record.date).toLocaleDateString()},${record.status}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `attendance-report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isTeacher) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Attendance</h2>
            <div className="flex gap-2 items-center">
              <FiCalendar className="text-gray-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={exportToPDF}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                <FiDownload size={16} />
                PDF
              </button>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <FiDownload size={16} />
                CSV
              </button>
            </div>
          </div>

          <div className="mb-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              💡 <strong>Quick Actions:</strong> Click on status buttons to mark attendance. 
              Use keyboard shortcuts: P (Present), L (Late), A (Absent)
            </p>
          </div>

          {students.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No students in this class yet.</p>
          ) : (
            <>
              <div className="mb-4 flex gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-green-500 rounded"></span>
                  <span>Present ({Object.values(attendance).filter(s => s === 'present').length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-yellow-500 rounded"></span>
                  <span>Late ({Object.values(attendance).filter(s => s === 'late').length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-red-500 rounded"></span>
                  <span>Absent ({Object.values(attendance).filter(s => s === 'absent').length})</span>
                </div>
              </div>

              <div className="space-y-2 mb-6 max-h-96 overflow-y-auto">
                {students.map((student, index) => (
                  <div key={student._id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                    <div className="flex items-center gap-3">
                      <span className="text-gray-500 font-mono text-sm w-6">{index + 1}</span>
                      <img
                        src={student.profileImage ? `http://localhost:5000${student.profileImage}` : "/default-avatar.png"}
                        alt={student.fullName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <span className="font-medium">{student.fullName}</span>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatusChange(student._id, 'present')}
                        className={`px-4 py-2 rounded-lg transition font-medium ${
                          attendance[student._id] === 'present'
                            ? 'bg-green-500 text-white shadow-md'
                            : 'bg-gray-100 hover:bg-green-100 text-gray-700'
                        }`}
                      >
                        Present
                      </button>
                      <button
                        onClick={() => handleStatusChange(student._id, 'late')}
                        className={`px-4 py-2 rounded-lg transition font-medium ${
                          attendance[student._id] === 'late'
                            ? 'bg-yellow-500 text-white shadow-md'
                            : 'bg-gray-100 hover:bg-yellow-100 text-gray-700'
                        }`}
                      >
                        Late
                      </button>
                      <button
                        onClick={() => handleStatusChange(student._id, 'absent')}
                        className={`px-4 py-2 rounded-lg transition font-medium ${
                          attendance[student._id] === 'absent'
                            ? 'bg-red-500 text-white shadow-md'
                            : 'bg-gray-100 hover:bg-red-100 text-gray-700'
                        }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setAttendance({})}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  Clear All
                </button>
                <button
                  onClick={handleSaveAttendance}
                  disabled={loading || Object.keys(attendance).length === 0}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const stats = calculateStats();

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">My Attendance</h2>
          <div className="flex gap-2">
            <button
              onClick={exportToPDF}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              <FiDownload size={16} />
              PDF
            </button>
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              <FiDownload size={16} />
              CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Days</p>
            <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Present</p>
            <p className="text-2xl font-bold text-green-600">{stats.present}</p>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Late</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Absent</p>
            <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-6 rounded-lg mb-6">
          <p className="text-sm opacity-90">Attendance Rate</p>
          <p className="text-4xl font-bold">{stats.percentage}%</p>
          <div className="mt-3 bg-white bg-opacity-20 rounded-full h-2">
            <div 
              className="bg-white h-2 rounded-full transition-all duration-500"
              style={{ width: `${stats.percentage}%` }}
            ></div>
          </div>
        </div>

        <h3 className="font-bold mb-3">Attendance History</h3>
        {myAttendance.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No attendance records yet.</p>
        ) : (
          <div className="space-y-2">
            {myAttendance.map((record, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:shadow-md transition">
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 font-mono text-sm">{index + 1}</span>
                  <span className="font-medium">
                    {new Date(record.date).toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
                <span className={`px-4 py-1 rounded-full text-sm font-medium ${
                  record.status === 'present' 
                    ? 'bg-green-100 text-green-700' 
                    : record.status === 'late'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
                }`}>
                  {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}