import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./styles.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import { AnnouncementsViewPage, NotificationsPage, ProfilePage } from "./pages/SharedPages";
import {
  StudentComplaints,
  StudentDashboard,
  StudentServices,
  StudentSubmitComplaint,
  StudentVehicleRequirement,
} from "./pages/StudentPages";
import {
  WardenAnnouncements,
  WardenComplaints,
  WardenDashboard,
  WardenServiceRequests,
  WardenVehicleRequests,
} from "./pages/WardenPages";
import {
  AdminAnalytics,
  AdminDashboard,
  AdminHostelsAndCategories,
  AdminUsers,
  AdminVehicleRequests,
  AdminVehicles,
  AdminWardens,
} from "./pages/AdminPages";
import { StaffManagerDashboard, StaffManagerTasks, StaffManagerWorkers } from "./pages/StaffManagerPages";
import { StudentLeavePage, VerifyLeavePassPage, WardenLeavePage } from "./pages/LeavePages";
import HostelStudentsPage from "./pages/HostelStudentsPage";

function defaultHomeForRole(role) {
  const r = String(role || "STUDENT").toUpperCase();
  if (r === "ADMIN") return "/admin/dashboard";
  if (r === "WARDEN") return "/warden/dashboard";
  if (r === "STAFF_MANAGER") return "/staff-manager/dashboard";
  return "/student/dashboard";
}

function ProtectedRoute({ allowedRoles, children }) {
  const { token, user } = useAuth();
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  const rawRole = String(user.role || "STUDENT").toUpperCase();
  const role = rawRole === "CITIZEN" ? "STUDENT" : rawRole;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={defaultHomeForRole(role)} replace />;
  }
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { token, user } = useAuth();
  const rawRole = String(user?.role || "STUDENT").toUpperCase();
  const role = rawRole === "CITIZEN" ? "STUDENT" : rawRole;

  React.useEffect(() => {
    const isDark = localStorage.getItem("hc_dark_mode") === "true";
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={token && user ? <Navigate to={defaultHomeForRole(role)} replace /> : <AuthPage initialView="site" />}
      />
      <Route
        path="/login"
        element={token && user ? <Navigate to={defaultHomeForRole(role)} replace /> : <AuthPage initialView="login" />}
      />
      <Route
        path="/register"
        element={token && user ? <Navigate to={defaultHomeForRole(role)} replace /> : <AuthPage initialView="register" />}
      />

      {/* Student Routes */}
      <Route
        path="/student/dashboard"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentDashboard /></ProtectedRoute>}
      />
      <Route
        path="/student/submit-complaint"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentSubmitComplaint /></ProtectedRoute>}
      />
      <Route
        path="/student/complaints"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentComplaints /></ProtectedRoute>}
      />
      <Route
        path="/student/vehicle-requirement"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentVehicleRequirement /></ProtectedRoute>}
      />
      <Route
        path="/student/services"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentServices /></ProtectedRoute>}
      />
      <Route
        path="/student/leave-application"
        element={<ProtectedRoute allowedRoles={["STUDENT"]}><StudentLeavePage /></ProtectedRoute>}
      />

      {/* Warden Routes */}
      <Route
        path="/warden/dashboard"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><WardenDashboard /></ProtectedRoute>}
      />
      <Route
        path="/warden/complaints"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><WardenComplaints /></ProtectedRoute>}
      />
      <Route
        path="/warden/vehicle-requests"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><WardenVehicleRequests /></ProtectedRoute>}
      />
      <Route
        path="/warden/service-requests"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><WardenServiceRequests /></ProtectedRoute>}
      />
      <Route
        path="/warden/leave-applications"
        element={<ProtectedRoute allowedRoles={["WARDEN"]}><WardenLeavePage /></ProtectedRoute>}
      />
      <Route
        path="/warden/students"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><HostelStudentsPage /></ProtectedRoute>}
      />
      <Route
        path="/warden/announcements"
        element={<ProtectedRoute allowedRoles={["WARDEN", "ADMIN"]}><WardenAnnouncements /></ProtectedRoute>}
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminDashboard /></ProtectedRoute>}
      />
      <Route
        path="/admin/complaints"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><WardenComplaints /></ProtectedRoute>}
      />
      <Route
        path="/admin/vehicle-requests"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminVehicleRequests /></ProtectedRoute>}
      />
      <Route
        path="/admin/vehicles"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminVehicles /></ProtectedRoute>}
      />
      <Route
        path="/admin/users"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminUsers /></ProtectedRoute>}
      />
      <Route
        path="/admin/wardens"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminWardens /></ProtectedRoute>}
      />
      <Route
        path="/admin/students"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><HostelStudentsPage /></ProtectedRoute>}
      />
      <Route
        path="/admin/hostels"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminHostelsAndCategories /></ProtectedRoute>}
      />
      <Route
        path="/admin/analytics"
        element={<ProtectedRoute allowedRoles={["ADMIN"]}><AdminAnalytics /></ProtectedRoute>}
      />

      {/* Staff Manager Routes */}
      <Route
        path="/staff-manager/dashboard"
        element={<ProtectedRoute allowedRoles={["STAFF_MANAGER"]}><StaffManagerDashboard /></ProtectedRoute>}
      />
      <Route
        path="/staff-manager/tasks"
        element={<ProtectedRoute allowedRoles={["STAFF_MANAGER"]}><StaffManagerTasks /></ProtectedRoute>}
      />
      <Route
        path="/staff-manager/workers"
        element={<ProtectedRoute allowedRoles={["STAFF_MANAGER"]}><StaffManagerWorkers /></ProtectedRoute>}
      />

      {/* Shared Authenticated Routes */}
      <Route
        path="/verify-leave"
        element={<ProtectedRoute allowedRoles={["STAFF_MANAGER", "WARDEN", "ADMIN"]}><VerifyLeavePassPage /></ProtectedRoute>}
      />
      <Route
        path="/announcements"
        element={<ProtectedRoute><AnnouncementsViewPage /></ProtectedRoute>}
      />
      <Route
        path="/notifications"
        element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>}
      />
      <Route
        path="/profile"
        element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
      />

      {/* Fallback */}
      <Route
        path="*"
        element={<Navigate to={token && user ? defaultHomeForRole(role) : "/"} replace />}
      />
    </Routes>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Something went wrong</h2>
            <p className="text-xs text-slate-500">{this.state.error?.message || "Unexpected rendering error."}</p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = "/";
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </ErrorBoundary>
);
