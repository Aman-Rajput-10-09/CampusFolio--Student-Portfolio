import { CampusFeed, NoticeBoard } from "./pages/Campus";
import { ContributionsPage } from "./pages/ContributionsPage";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminNewsletterPage } from "./pages/AdminNewsletterPage";
import { NewsletterEditionsPage } from "./pages/NewsletterEditionsPage";
import { NewsletterStudioPage } from "./pages/NewsletterStudioPage";
import { FacultyDashboard } from "./pages/FacultyDashboard";
import { FacultyRagBot } from "./pages/FacultyRagBot";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { StudentDashboard } from "./pages/StudentDashboard";
import { StudentDirectoryPage } from "./pages/StudentDirectoryPage";
import { TeamPage } from "./pages/TeamPage";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/campus" element={
            <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}><CampusFeed /></ProtectedRoute>
          } />
          <Route path="/notices" element={
            <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}><NoticeBoard /></ProtectedRoute>
          } />
          <Route path="/contributions" element={
            <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}><ContributionsPage /></ProtectedRoute>
          } />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/newsletters"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <NewsletterEditionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/newsletters/studio/:id"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <NewsletterStudioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/newsletters/wizard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminNewsletterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/directory"
            element={
              <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
                <StudentDirectoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/team"
            element={
              <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
                <TeamPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/faculty"
            element={
              <ProtectedRoute allowedRoles={["faculty", "admin"]}>
                <FacultyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/faculty/rag"
            element={
              <ProtectedRoute allowedRoles={["faculty", "admin"]}>
                <FacultyRagBot />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
