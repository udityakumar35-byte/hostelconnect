import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  Eye,
  EyeOff,
  KeyRound,
  Megaphone,
  MoreVertical,
  Pin,
  Save,
  UserCircle,
  X,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";
import {
  Alert,
  EmptyState,
  LoadingSpinner,
  MaterialTableCard,
  PageHeader,
  formatDateTime,
} from "../components/UiComponents";

export function AnnouncementsViewPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiClient
      .get("/announcements")
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Hostel Announcements" subtitle="Official notices, maintenance alerts, and campus updates from Wardens & Administration." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <div className="md-card">
          <EmptyState icon={Megaphone} title="No announcements posted" description="Hostel notices published by wardens or admins will appear here." />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {items.map((a) => (
            <div
              key={a.id}
              className={`md-card p-6 transition-transform duration-200 hover:-translate-y-0.5 ${
                a.pinned ? "ring-2 ring-blue-500/30" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  {a.pinned && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-tr from-blue-600 to-blue-500 text-white text-[11px] font-semibold shadow-xs">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold">{a.category}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                    Hostel: {a.targetBlock || "ALL"}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">{formatDateTime(a.createdAt)}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
              <p className="text-sm text-slate-600 mt-2 whitespace-pre-line leading-relaxed">{a.content}</p>
              <hr className="md-divider my-4" />
              <p className="text-xs text-slate-400">Posted by <strong className="text-slate-600">{a.authorName}</strong> ({a.authorRole})</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getRelativeTimeLabel(dt) {
  if (!dt) return "Just now";
  const time = new Date(dt).getTime();
  if (Number.isNaN(time)) return String(dt);
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(dt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function getDateGroupLabel(dt) {
  if (!dt) return "Recent";
  const date = new Date(dt);
  if (Number.isNaN(date.getTime())) return "Recent";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const formatted = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  if (date.toDateString() === today.toDateString()) return `Today, ${formatted}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${formatted}`;
  return formatted;
}

function getNotificationTone(n) {
  const haystack = `${n?.type || ""} ${n?.title || ""}`.toUpperCase();
  if (
    haystack.includes("REJECT") ||
    haystack.includes("CANCEL") ||
    haystack.includes("FAIL") ||
    haystack.includes("DENIED")
  ) {
    return {
      kind: "danger",
      orbClass: "hc-notif-orb-danger",
      dotClass: "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]",
      Icon: X,
    };
  }
  if (
    haystack.includes("APPROV") ||
    haystack.includes("PASS") ||
    haystack.includes("RESOLV") ||
    haystack.includes("COMPLET") ||
    haystack.includes("SUCCESS") ||
    haystack.includes("RETURN") ||
    haystack.includes("EXIT")
  ) {
    return {
      kind: "success",
      orbClass: "hc-notif-orb-success",
      dotClass: "bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.9)]",
      Icon: Check,
    };
  }
  return {
    kind: "warning",
    orbClass: "hc-notif-orb-warning",
    dotClass: "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.85)]",
    Icon: Bell,
  };
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { refreshUnreadCount } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [filterMode, setFilterMode] = useState("ALL");

  const load = () => {
    setLoading(true);
    apiClient
      .get("/notifications")
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const markRead = async (id) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllRead = async () => {
    setMenuOpen(false);
    try {
      await apiClient.put("/notifications/read-all");
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const visibleItems = useMemo(() => {
    if (filterMode === "UNREAD") return items.filter((n) => !n.read);
    return items;
  }, [items, filterMode]);

  const groupedSections = useMemo(() => {
    const groups = [];
    const byLabel = new Map();
    visibleItems.forEach((n) => {
      const label = getDateGroupLabel(n.createdAt);
      if (!byLabel.has(label)) {
        const bucket = { label, entries: [] };
        byLabel.set(label, bucket);
        groups.push(bucket);
      }
      byLabel.get(label).entries.push(n);
    });
    return groups;
  }, [visibleItems]);

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <div className="max-w-3xl mx-auto">
      <Alert type="error" message={error} onClose={() => setError("")} />

      <div className="hc-notif-panel rounded-3xl shadow-xl overflow-hidden">
        {/* Adaptive Panel Header */}
        <div className="hc-notif-header px-5 sm:px-7 pt-6 pb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="hc-notif-icon-btn w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="hc-notif-title text-lg sm:text-xl font-bold tracking-tight">Notification</h1>
              <p className="hc-notif-subtitle text-[11px]">
                {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}` : "All caught up"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <div className="hc-notif-seg hidden sm:flex items-center rounded-full p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterMode("ALL")}
                className={`px-3 py-1 rounded-full transition-colors ${
                  filterMode === "ALL" ? "hc-notif-seg-active" : "hc-notif-seg-idle"
                }`}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("UNREAD")}
                className={`px-3 py-1 rounded-full transition-colors ${
                  filterMode === "UNREAD" ? "hc-notif-seg-active" : "hc-notif-seg-idle"
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="hc-notif-icon-btn hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark All Read
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Notification actions"
              className="hc-notif-icon-btn w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="hc-notif-menu absolute right-0 top-12 z-30 w-48 rounded-2xl shadow-xl p-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode("ALL");
                    setMenuOpen(false);
                  }}
                  className="hc-notif-menu-item w-full text-left px-3 py-2 rounded-xl"
                >
                  Show All Notifications
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode("UNREAD");
                    setMenuOpen(false);
                  }}
                  className="hc-notif-menu-item w-full text-left px-3 py-2 rounded-xl"
                >
                  Show Unread Only
                </button>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="hc-notif-menu-item-accent w-full text-left px-3 py-2 rounded-xl font-semibold"
                >
                  Mark All as Read
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    load();
                  }}
                  className="hc-notif-menu-item w-full text-left px-3 py-2 rounded-xl"
                >
                  Refresh
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Date-Grouped Notification Cards */}
        <div className="p-5 sm:p-7 space-y-6">
          {loading ? (
            <div className="hc-notif-subtitle py-12 text-center text-sm">Loading notifications...</div>
          ) : groupedSections.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <div className="hc-notif-icon-btn w-14 h-14 rounded-full flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <p className="hc-notif-title text-base font-bold">No notifications</p>
              <p className="hc-notif-subtitle text-xs max-w-sm mx-auto">
                {filterMode === "UNREAD"
                  ? "You have read all your HostelConnect alerts."
                  : "Updates on leave approvals, passes, complaints, and transport requests will appear here."}
              </p>
            </div>
          ) : (
            groupedSections.map((group) => (
              <div key={group.label} className="space-y-3">
                <h2 className="hc-notif-date text-xs sm:text-sm font-semibold px-1">{group.label}</h2>
                <div className="space-y-3">
                  {group.entries.map((n) => {
                    const tone = getNotificationTone(n);
                    const IconComponent = tone.Icon;
                    return (
                      <div
                        key={n.id}
                        onClick={() => {
                          if (!n.read) markRead(n.id);
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && !n.read) {
                            e.preventDefault();
                            markRead(n.id);
                          }
                        }}
                        className={`hc-notif-card group rounded-2xl px-4 sm:px-5 py-4 flex items-center justify-between gap-4 transition-all ${
                          n.read ? "hc-notif-card-read" : "hc-notif-card-unread cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div
                            className={`hc-notif-orb ${tone.orbClass} w-12 h-12 rounded-full flex items-center justify-center shrink-0`}
                          >
                            <IconComponent className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <h3 className="hc-notif-title text-sm sm:text-[15px] font-bold truncate">
                              {n.title || "Notification"}
                            </h3>
                            <p className="hc-notif-body text-xs sm:text-sm mt-0.5 leading-relaxed">
                              {n.message}
                            </p>
                            <span
                              title={formatDateTime(n.createdAt)}
                              className="hc-notif-pill inline-block mt-2 px-2.5 py-0.5 rounded-md text-[11px] font-medium"
                            >
                              {getRelativeTimeLabel(n.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full transition-opacity ${
                              n.read ? "hc-notif-dot-read" : tone.dotClass
                            }`}
                            title={n.read ? "Read" : "Unread — click to mark read"}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    studentId: user?.studentId || "",
    hostelBlock: user?.hostelBlock || "",
    roomNumber: user?.roomNumber || "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPw, setShowPw] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    apiClient.get("/hostels").then((r) => setHostels(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const selected = hostels.find((h) => h.name === form.hostelBlock);
    if (!selected) {
      setRooms([]);
      return;
    }
    apiClient
      .get("/rooms", { params: { hostelId: selected.id } })
      .then((r) => setRooms(r.data || []))
      .catch(() => setRooms([]));
  }, [form.hostelBlock, hostels]);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await apiClient.put("/auth/profile", form);
      await refreshProfile();
      setMsg("Profile updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwMsg("");
    if (pwForm.newPassword.length < 6) {
      setPwError("New password must be at least 6 characters.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("New password and confirm password do not match.");
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiClient.put("/auth/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwMsg(res.data?.message || "Password updated successfully.");
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="h-44 sm:h-52 rounded-2xl relative overflow-hidden shadow-lg border border-slate-200/80">
        <img
          src="/sistec-campus-banner.jpg"
          alt="Welcome to SISTec-R Ratibad Campus"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
      </div>

      <div className="mx-4 sm:mx-6 -mt-14 mb-6 relative z-10 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-2xl font-bold flex items-center justify-center shadow-lg shadow-blue-500/30">
            {(user?.name || "U").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">{user?.role}</span>
          {user?.studentId && <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">ID: {user.studentId}</span>}
          {user?.employeeId && <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">Emp: {user.employeeId}</span>}
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={msg} onClose={() => setMsg("")} />

      <form onSubmit={handleSave} className="md-card p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-3 border-b border-slate-100">
          <UserCircle className="w-4 h-4 text-blue-600" /> Profile Information
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          {user?.role === "STUDENT" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student ID</label>
                <input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel</label>
                <select
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value, roomNumber: "" })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Select Hostel</option>
                  {hostels.map((h) => (
                    <option key={h.id} value={h.name}>{h.name} ({h.type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number</label>
                {rooms.length > 0 ? (
                  <select
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Select Room</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.roomNumber}>
                        Floor {r.floor} — Room {r.roomNumber}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                )}
              </div>
            </>
          )}
        </div>
        <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-blue-500/25">
          <Save className="w-4 h-4" /> {busy ? "Saving..." : "Save Changes"}
        </button>
      </form>

      <div className="mt-6">
        <Alert type="error" message={pwError} onClose={() => setPwError("")} />
        <Alert type="success" message={pwMsg} onClose={() => setPwMsg("")} />

        <form onSubmit={handlePasswordChange} className="md-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <KeyRound className="w-4 h-4 text-blue-600" /> Change Password
            </div>
            <span className="text-xs text-slate-400">Minimum 6 characters</span>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password *</label>
              <div className="relative">
                <input
                  required
                  type={showPw.current ? "text" : "password"}
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw({ ...showPw, current: !showPw.current })}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle current password visibility"
                >
                  {showPw.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password *</label>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={showPw.next ? "text" : "password"}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw({ ...showPw, next: !showPw.next })}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle new password visibility"
                >
                  {showPw.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password *</label>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  type={showPw.confirm ? "text" : "password"}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter new password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw({ ...showPw, confirm: !showPw.confirm })}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showPw.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={pwBusy}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" /> {pwBusy ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
