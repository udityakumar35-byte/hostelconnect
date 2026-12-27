import React, { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  Car,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Palette,
  PlusCircle,
  QrCode,
  Search,
  Shield,
  SlidersHorizontal,
  Sun,
  UserCheck,
  UserCircle,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DigitalIdModal } from "./UiComponents";

const ROLE_MENUS = {
  STUDENT: [
    { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/student/submit-complaint", label: "Submit Complaint", icon: PlusCircle },
    { to: "/student/complaints", label: "My Complaints", icon: ClipboardList },
    { to: "/student/vehicle-requirement", label: "Vehicle Requirement", icon: Car },
    { to: "/student/leave-application", label: "Hostel Leave", icon: CalendarCheck },
    { to: "/student/services", label: "Hostel Services", icon: FileText },
    { to: "/announcements", label: "Announcements", icon: Megaphone },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: true },
    { to: "/profile", label: "My Profile", icon: UserCircle },
  ],
  WARDEN: [
    { to: "/warden/dashboard", label: "Warden Dashboard", icon: LayoutDashboard },
    { to: "/warden/complaints", label: "All Complaints", icon: ClipboardList },
    { to: "/warden/vehicle-requests", label: "Vehicle Requests", icon: Car },
    { to: "/warden/leave-applications", label: "Leave Approvals", icon: CalendarCheck },
    { to: "/verify-leave", label: "Verify Leave Pass", icon: QrCode },
    { to: "/warden/service-requests", label: "Student Requests", icon: FileText },
    { to: "/warden/students", label: "Hostel Students", icon: Users },
    { to: "/warden/announcements", label: "Announcements", icon: Megaphone },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: true },
    { to: "/profile", label: "Profile", icon: UserCircle },
  ],
  ADMIN: [
    { to: "/admin/dashboard", label: "Admin Dashboard", icon: LayoutDashboard },
    { to: "/admin/complaints", label: "All Complaints", icon: ClipboardList },
    { to: "/admin/vehicle-requests", label: "Vehicle Requests", icon: Car },
    { to: "/admin/vehicles", label: "Vehicle Fleet", icon: Building2 },
    { to: "/admin/wardens", label: "Hostel Wardens", icon: UserCheck },
    { to: "/admin/students", label: "Hostel Students", icon: Users },
    { to: "/admin/users", label: "Users & Staff", icon: Users },
    { to: "/admin/hostels", label: "Hostels & Categories", icon: Home },
    { to: "/admin/analytics", label: "Reports & Analytics", icon: BarChart3 },
    { to: "/verify-leave", label: "Verify Leave Pass", icon: QrCode },
    { to: "/warden/announcements", label: "Announcements", icon: Megaphone },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: true },
    { to: "/profile", label: "My Profile", icon: UserCircle },
  ],
  STAFF_MANAGER: [
    { to: "/staff-manager/dashboard", label: "Manager Dashboard", icon: LayoutDashboard },
    { to: "/staff-manager/tasks", label: "Dispatch & Tasks", icon: ClipboardList },
    { to: "/staff-manager/workers", label: "Staff Roster", icon: Users },
    { to: "/verify-leave", label: "Verify Leave Pass", icon: QrCode },
    { to: "/announcements", label: "Announcements", icon: Megaphone },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: true },
    { to: "/profile", label: "Profile", icon: UserCircle },
  ],
};

const ACCENT_GRADIENTS = {
  blue: "from-blue-600 to-blue-500 shadow-blue-500/35",
  indigo: "from-indigo-600 to-blue-600 shadow-indigo-500/35",
  sky: "from-sky-500 to-blue-600 shadow-sky-500/35",
  emerald: "from-emerald-600 to-teal-500 shadow-emerald-500/35",
};

export default function Layout({ children }) {
  const { user, logout, unreadCount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [sidenavTheme, setSidenavTheme] = useState(() => localStorage.getItem("hc_sidenav_theme") || "white");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("hc_dark_mode") === "true");
  const [accent, setAccent] = useState(() => localStorage.getItem("hc_accent") || "blue");
  const [quickSearch, setQuickSearch] = useState("");

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("hc_dark_mode", String(next));
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const role = String(user?.role || "STUDENT").toUpperCase();
  const normalizedRole = role === "CITIZEN" ? "STUDENT" : role;
  const menu = ROLE_MENUS[normalizedRole] || ROLE_MENUS.STUDENT;
  const currentItem = menu.find((m) => location.pathname.startsWith(m.to)) || menu[0];

  const changeTheme = (theme) => {
    setSidenavTheme(theme);
    localStorage.setItem("hc_sidenav_theme", theme);
  };

  const changeAccent = (color) => {
    setAccent(color);
    localStorage.setItem("hc_accent", color);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const isDark = darkMode || sidenavTheme === "dark";
  const isTranslucent = !darkMode && sidenavTheme === "translucent";

  const sidenavSurface = isDark
    ? "bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white shadow-2xl shadow-slate-900/25 border border-slate-800"
    : isTranslucent
    ? "bg-white/80 backdrop-blur-xl text-slate-800 shadow-xl border border-white/80"
    : "bg-white text-slate-800 shadow-xl border border-slate-200/80";

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Material Dashboard Floating Inset Sidenav */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:m-4 lg:rounded-2xl flex flex-col transition-transform duration-200 lg:translate-x-0 ${sidenavSurface} ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${ACCENT_GRADIENTS[accent]} text-white flex items-center justify-center shadow-lg`}>
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className={`font-bold text-base block leading-tight tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                HostelConnect
              </span>
              <span className={`text-[11px] font-medium block ${isDark ? "text-blue-300" : "text-blue-600"}`}>
                Smart Campus Living
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className={`lg:hidden p-1.5 rounded-lg ${isDark ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <hr className={isDark ? "md-divider-light mx-4" : "md-divider mx-4"} />

        {/* Role indicator pill */}
        <div className="px-4 pt-3 pb-2">
          <div
            className={`px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold tracking-wide ${
              isDark
                ? "bg-white/10 text-blue-200 border border-white/10"
                : "bg-blue-50 text-blue-700 border border-blue-100"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{normalizedRole} PORTAL</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
          {menu.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
                  isActive
                    ? isDark
                      ? `bg-gradient-to-tr ${ACCENT_GRADIENTS[accent]} text-white shadow-md`
                      : "bg-[#e6f4ff] text-[#0085db] font-semibold"
                    : isDark
                    ? "text-slate-300 hover:bg-white/10 hover:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </span>
              {badge && unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white shadow-xs">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <hr className={isDark ? "md-divider-light mx-4" : "md-divider mx-4"} />

        {/* Sidenav User Footer */}
        <div className="p-3.5">
          <div
            className={`rounded-2xl p-3 flex items-center justify-between gap-2 ${
              isDark ? "bg-white/10 border border-white/10" : "bg-[#eef6ff] border border-blue-100/70"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-9 h-9 rounded-full bg-gradient-to-tr ${ACCENT_GRADIENTS[accent]} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs`}>
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{user?.name}</p>
                <p className={`text-[11px] capitalize truncate ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                  {normalizedRole.replace("_", " ").toLowerCase()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className={`p-2 rounded-xl transition-colors shrink-0 ${
                isDark ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-blue-600 hover:bg-blue-100/70"
              }`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-[17.5rem] flex flex-col min-w-0">
        {/* Glassy Sticky Material Navbar */}
        <header className="sticky top-3 z-20 mx-4 mt-3 px-4 sm:px-6 py-3 rounded-2xl bg-white/80 backdrop-blur-md border border-white/80 shadow-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Home className="w-3.5 h-3.5" />
                <ChevronRight className="w-3 h-3" />
                <span className="capitalize">{normalizedRole.toLowerCase()}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-slate-600 font-medium truncate">{currentItem?.label || "Overview"}</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
                {currentItem?.label || "HostelConnect"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (normalizedRole === "ADMIN") navigate("/admin/complaints");
                else if (normalizedRole === "WARDEN") navigate("/warden/complaints");
                else if (normalizedRole === "STAFF_MANAGER") navigate("/staff-manager/tasks");
                else navigate("/student/complaints");
              }}
              className="hidden md:flex items-center relative"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
              <input
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Try searching complaints..."
                className="w-52 pl-8 pr-3 py-1.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-400"
              />
            </form>

            <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              {user?.hostelBlock
                ? `${user.hostelBlock}${user?.roomNumber ? ` • Rm ${user.roomNumber}` : ""}`
                : "Central Hostel Office"}
            </span>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="p-2 rounded-full text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="p-2 rounded-full text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              title="UI Appearance Configurator"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="relative p-2 rounded-full text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full hover:bg-slate-100 transition-colors text-left"
            >
              <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${ACCENT_GRADIENTS[accent]} text-white text-xs font-bold flex items-center justify-center`}>
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="leading-tight">
                <span className="block text-xs font-bold text-slate-800 max-w-[120px] truncate">{user?.name}</span>
                <span className="block text-[10px] text-slate-400 capitalize">{normalizedRole.replace("_", " ").toLowerCase()}</span>
              </div>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 pt-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Material Dashboard Footer */}
        <footer className="hidden lg:flex px-6 py-4 text-xs text-slate-400 flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl w-full mx-auto">
          <span>© {new Date().getFullYear()} HostelConnect • Smart Hostel Management & Complaint Resolution</span>
          <span className="font-medium text-slate-500">Integrated Student, Warden, Staff & Transport Portal</span>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (App-Vibe Tab Bar) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
        {[
          { label: "Home", icon: Home, to: menu[0]?.to || "/" },
          {
            label: normalizedRole === "STAFF" || normalizedRole === "STAFF_MANAGER" ? "Tasks" : "Complaints",
            icon: ClipboardList,
            to:
              normalizedRole === "STUDENT"
                ? "/student/complaints"
                : normalizedRole === "WARDEN"
                ? "/warden/complaints"
                : normalizedRole === "ADMIN"
                ? "/admin/complaints"
                : normalizedRole === "STAFF_MANAGER"
                ? "/staff-manager/tasks"
                : "/staff/tasks",
          },
          { label: "ID Card", icon: CreditCard, action: () => setIdCardOpen(true) },
          { label: "Notice", icon: Bell, to: "/notifications", badge: unreadCount },
          { label: "Profile", icon: UserCircle, to: "/profile" },
        ].map((item) => {
          const Icon = item.icon;
          if (item.action) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="flex flex-col items-center gap-0.5 px-3 py-1 text-slate-500 hover:text-blue-600"
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          }
          const active = location.pathname.startsWith(item.to);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.to)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 transition-colors ${
                active ? "text-blue-600" : "text-slate-500"
              }`}
            >
              {active && <span className="absolute -top-1.5 inset-x-2 h-0.5 rounded-full bg-blue-600" />}
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <DigitalIdModal open={idCardOpen} onClose={() => setIdCardOpen(false)} user={user} />

      {/* Material Dashboard-style UI Configurator Drawer */}
      {configOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-xs" onClick={() => setConfigOpen(false)}>
          <div
            className="w-80 bg-white h-full shadow-2xl p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Portal Configurator</h3>
                    <p className="text-xs text-slate-500">Customize dashboard appearance</p>
                  </div>
                </div>
                <button type="button" onClick={() => setConfigOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Accent Color</p>
                  <div className="flex items-center gap-3">
                    {Object.keys(ACCENT_GRADIENTS).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => changeAccent(c)}
                        className={`w-8 h-8 rounded-full bg-gradient-to-tr ${ACCENT_GRADIENTS[c]} transition-transform ${
                          accent === c ? "scale-110 ring-2 ring-offset-2 ring-slate-800" : "opacity-80 hover:opacity-100"
                        }`}
                        title={c}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Theme Mode</p>
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
                      {darkMode ? "Dark Mode Active" : "Light Mode Active"}
                    </span>
                    <span className="text-[11px] text-blue-600 font-bold">
                      {darkMode ? "Switch to Light" : "Switch to Dark"}
                    </span>
                  </button>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Sidenav Style</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ["dark", "Dark"],
                      ["white", "White"],
                      ["translucent", "Glass"],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => changeTheme(val)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                          sidenavTheme === val
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              Preferences are saved locally in your browser for your HostelConnect workspace.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
