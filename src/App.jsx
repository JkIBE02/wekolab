// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { RefreshProvider } from "./context/RefreshContext";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ArchivedClasses from "./pages/ArchivedClasses";
import ProtectedRoute from "./components/ProtectedRoute";
import SettingsPage from "./pages/Settings";
import ClassLayout from "./pages/ClassLayout/ClassLayout";
import ClassworkDetail from "./pages/ClassworkDetail";
import QuizDetail from "./pages/QuizDetail";
import TermsPage from "./pages/TermsPage";
import QuizExamForm from "./pages/QuizExamForm";
import AdminDashboard from "./pages/AdminDashboard"; // ✅ Add this

export default function App() {
  return (
    <AuthProvider>
      <RefreshProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* ✅ Admin Dashboard - Must be admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Teacher Dashboard */}
            <Route
              path="/teacher-dashboard"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />

            {/* Student Dashboard */}
            <Route
              path="/student-dashboard"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            {/* Quiz & Exam Creation */}
            <Route
              path="/class/:classId/quiz/new"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <QuizExamForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/class/:classId/exam/new"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <QuizExamForm />
                </ProtectedRoute>
              }
            />

            {/* Quiz Detail */}
            <Route
              path="/class/:classId/quiz/:quizId"
              element={
                <ProtectedRoute>
                  <QuizDetail />
                </ProtectedRoute>
              }
            />

            {/* Archived Classes */}
            <Route
              path="/archive-class"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <ArchivedClasses />
                </ProtectedRoute>
              }
            />

            {/* Settings */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Class Pages */}
            <Route
              path="/class/:classId"
              element={
                <ProtectedRoute>
                  <ClassLayout />
                </ProtectedRoute>
              }
            />
            <Route
              path="/classwork/:classworkId"
              element={
                <ProtectedRoute>
                  <ClassworkDetail />
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </RefreshProvider>
    </AuthProvider>
  );
}