import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

const CampusFeed = lazy(() =>
  import("./pages/Campus").then((m) => ({ default: m.CampusFeed }))
);
const NoticeBoard = lazy(() =>
  import("./pages/Campus").then((m) => ({ default: m.NoticeBoard }))
);
const ContributionsPage = lazy(() =>
  import("./pages/ContributionsPage").then((m) => ({ default: m.ContributionsPage }))
);
const AdminDashboard = lazy(() =>
  import("./pages/AdminDashboard").then((m) => ({ default: m.AdminDashboard }))
);
const AdminNewsletterPage = lazy(() =>
  import("./pages/AdminNewsletterPage").then((m) => ({ default: m.AdminNewsletterPage }))
);
const NewsletterEditionsPage = lazy(() =>
  import("./pages/NewsletterEditionsPage").then((m) => ({ default: m.NewsletterEditionsPage }))
);
const NewsletterStudioPage = lazy(() =>
  import("./pages/NewsletterStudioPage").then((m) => ({ default: m.NewsletterStudioPage }))
);
const FacultyDashboard = lazy(() =>
  import("./pages/FacultyDashboard").then((m) => ({ default: m.FacultyDashboard }))
);
const FacultyRagBot = lazy(() =>
  import("./pages/FacultyRagBot").then((m) => ({ default: m.FacultyRagBot }))
);
const StudentDashboard = lazy(() =>
  import("./pages/StudentDashboard").then((m) => ({ default: m.StudentDashboard }))
);
const StudentDirectoryPage = lazy(() =>
  import("./pages/StudentDirectoryPage").then((m) => ({ default: m.StudentDirectoryPage }))
);
const TeamPage = lazy(() =>
  import("./pages/TeamPage").then((m) => ({ default: m.TeamPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f7f6] text-sm font-medium text-slate-600">
      Loading…
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/campus"
              element={
                <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
                  <CampusFeed />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notices"
              element={
                <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
                  <NoticeBoard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contributions"
              element={
                <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
                  <ContributionsPage />
                </ProtectedRoute>
              }
            />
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
            <Route path="/team" element={<TeamPage />} />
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
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
