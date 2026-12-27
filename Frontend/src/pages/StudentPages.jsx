import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  Camera,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileText,
  ImagePlus,
  Megaphone,
  Phone,
  PlusCircle,
  Search,
  Send,
  Truck,
  Video,
  X,
  XCircle,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";
import ComplaintDetailModal from "../components/ComplaintDetailModal";
import LiveMediaCaptureModal from "../components/LiveMediaCaptureModal";
import {
  Alert,
  CampusGreetingHero,
  CircularRingCard,
  ConfirmDialog,
  DigitalIdModal,
  EmptyState,
  LoadingSpinner,
  MaterialTableCard,
  Modal,
  PageHeader,
  PriorityBadge,
  QuickActionGrid,
  RingSection,
  StatusBadge,
  formatDateTime,
} from "../components/UiComponents";

export function StudentDashboard() {
  const { user, unreadCount } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [idOpen, setIdOpen] = useState(false);

  const loadDashboard = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    Promise.all([
      apiClient.get("/dashboard/summary"),
      apiClient.get("/complaints"),
      apiClient.get("/announcements"),
      apiClient.get("/notifications"),
    ])
      .then(([s, c, a, n]) => {
        setSummary(s.data);
        setComplaints((c.data || []).slice(0, 5));
        setAnnouncements((a.data || []).slice(0, 3));
        setNotifications((n.data || []).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadDashboard(false);
  }, []);

  const totalC = summary?.totalComplaints ?? 0;
  const resolvedC = summary?.resolvedComplaints ?? 0;
  const pendingC = summary?.pendingComplaints ?? 0;
  const totalV = summary?.totalVehicleRequests ?? 0;
  const activeV = summary?.activeVehicleRequests ?? 0;

  const resolvedPct = totalC > 0 ? Math.round((resolvedC / totalC) * 100) : 100;
  const pendingPct = totalC > 0 ? Math.round((pendingC / totalC) * 100) : 0;
  const vehiclePct = totalV > 0 ? Math.round(((totalV - activeV) / totalV) * 100) : 100;

  return (
    <div>
      <CampusGreetingHero
        user={user}
        bannerTag="Takshila • Tejaswini • Nalanda Hostels"
        onOpenIdCard={() => setIdOpen(true)}
        rightActions={
          <button
            type="button"
            onClick={() => navigate("/student/submit-complaint")}
            className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <PlusCircle className="w-4 h-4" /> Submit Complaint
          </button>
        }
      />

      <RingSection
        title="Hostel Activity"
        onRefresh={() => loadDashboard(true)}
        refreshing={refreshing}
      >
        <CircularRingCard
          label="Resolved"
          valueText={loading ? "—" : `${resolvedPct}%`}
          percent={resolvedPct}
          subText={`${resolvedC} of ${totalC} complaints`}
          color="#16a34a"
        />
        <CircularRingCard
          label="Pending"
          valueText={loading ? "—" : `${pendingC}`}
          percent={pendingPct}
          subText={totalC > 0 ? `${pendingPct}% active tickets` : "No pending complaints"}
          color="#f59e0b"
        />
        <CircularRingCard
          label="Vehicle Trips"
          valueText={loading ? "—" : `${activeV}/${totalV}`}
          percent={vehiclePct}
          subText="Active / Total requests"
          color="#0d9488"
        />
      </RingSection>

      <QuickActionGrid
        title="Hostel Hub"
        items={[
          { label: "Submit Complaint", icon: PlusCircle, onClick: () => navigate("/student/submit-complaint"), tone: "blue" },
          { label: "My Complaints", icon: ClipboardList, onClick: () => navigate("/student/complaints"), tone: "indigo" },
          { label: "Vehicle Requirement", icon: Car, onClick: () => navigate("/student/vehicle-requirement"), tone: "emerald" },
          { label: "Hostel Leave", icon: CalendarCheck, onClick: () => navigate("/student/leave-application"), badge: summary?.pendingLeaveApplications ?? 0, tone: "blue" },
          { label: "Hostel Services", icon: FileText, onClick: () => navigate("/student/services"), tone: "amber" },
          { label: "Announcements", icon: Megaphone, onClick: () => navigate("/announcements"), tone: "blue" },
          { label: "Notifications", icon: Bell, onClick: () => navigate("/notifications"), badge: unreadCount, tone: "indigo" },
          { label: "Hostel ID Card", icon: CheckCircle2, onClick: () => setIdOpen(true), tone: "emerald" },
          { label: "My Profile", icon: Phone, onClick: () => navigate("/profile"), tone: "slate" },
        ]}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MaterialTableCard
            title="My Recent Complaints"
            subtitle="Live status of your latest hostel maintenance tickets"
            headerRight={
              <button
                type="button"
                onClick={() => navigate("/student/complaints")}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
              >
                View All
              </button>
            }
          >
            <div className="p-5">
              {loading ? (
                <LoadingSpinner />
              ) : complaints.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No complaints submitted"
                  description="Need maintenance in your room or block? Submit a complaint with a photo."
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/student/submit-complaint")}
                      className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold"
                    >
                      Submit Complaint
                    </button>
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {complaints.map((c) => (
                    <div key={c.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-blue-600">{c.complaintCode}</span>
                          <PriorityBadge priority={c.priority} />
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.categoryName} • {c.hostelBlock} Rm {c.roomNumber}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <StatusBadge status={c.status} />
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                          title="Track Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </MaterialTableCard>
        </div>

        <div className="space-y-6 mt-6">
          <div className="md-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-blue-600" /> Hostel Announcements
              </h2>
              <button type="button" onClick={() => navigate("/announcements")} className="text-xs font-semibold text-blue-600 hover:underline">
                All
              </button>
            </div>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500">No announcements yet.</p>
            ) : (
              <div className="space-y-2.5">
                {announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-xs font-bold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" /> Recent Notifications
              </h2>
              <button type="button" onClick={() => navigate("/notifications")} className="text-xs font-semibold text-blue-600 hover:underline">
                View All
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">No notifications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div key={n.id} className={`p-3 rounded-xl border text-xs ${n.read ? "bg-slate-50 border-slate-100 text-slate-500" : "bg-blue-50/70 border-blue-100 text-slate-800"}`}>
                    <p className="font-semibold">{n.title || "Update"}</p>
                    <p className="mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ComplaintDetailModal open={Boolean(selectedId)} complaintId={selectedId} onClose={() => setSelectedId(null)} />
      <DigitalIdModal open={idOpen} onClose={() => setIdOpen(false)} user={user} />
    </div>
  );
}

export function StudentSubmitComplaint() {
  const { user, refreshUnreadCount } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [captureMode, setCaptureMode] = useState(null); // null | "photo" | "video"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    title: "",
    category: "",
    hostelBlock: user?.hostelBlock || "",
    roomNumber: user?.roomNumber || "",
    priority: "MEDIUM",
    description: "",
  });

  useEffect(() => {
    apiClient.get("/categories").then((r) => setCategories(r.data || [])).catch(() => { });
    apiClient.get("/hostels").then((r) => setHostels(r.data || [])).catch(() => { });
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

  const attachMediaFile = (file, kindHint) => {
    if (!file) return;
    const isVideo = kindHint === "video" || (file.type && file.type.startsWith("video/"))
      || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(file.name || "");
    if (isVideo) {
      if (file.size > 25 * 1024 * 1024) {
        setError("Video must be 25 MB or smaller.");
        return;
      }
      setError("");
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
    } else {
      if (file.size > 10 * 1024 * 1024) {
        setError("Image must be 10 MB or smaller.");
        return;
      }
      setError("");
      if (preview) URL.revokeObjectURL(preview);
      setImageFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleImage = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((f) => attachMediaFile(f));
    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("category", form.category);
      fd.append("hostelBlock", form.hostelBlock);
      fd.append("roomNumber", form.roomNumber);
      fd.append("priority", form.priority);
      if (imageFile) {
        fd.append("image", imageFile);
      }
      if (videoFile) {
        fd.append("video", videoFile);
      }
      const { data } = await apiClient.post("/complaints", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      refreshUnreadCount();
      setSuccess(`Complaint ${data.complaintCode} submitted successfully!`);
      setTimeout(() => navigate("/student/complaints"), 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Submit Hostel Complaint" subtitle="Report electrical, plumbing, Wi-Fi, cleaning, mess, or room maintenance issues with photo proof." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} />

      <MaterialTableCard title="New Maintenance Ticket" subtitle="All fields marked * are required for fast dispatch">
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Complaint Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Ceiling fan not working in Room 104"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Complaint Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Level</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel *</label>
              {hostels.length > 0 ? (
                <select
                  required
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value, roomNumber: "" })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">Select hostel</option>
                  {hostels.map((h) => (
                    <option key={h.id} value={h.name}>{h.name} ({h.type})</option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })}
                  placeholder="Takshila Hostel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room / Washroom Location *</label>
              {rooms.length > 0 ? (
                <select
                  required
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">Select room or washroom</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.roomNumber}>
                      Floor {r.floor} — Room {r.roomNumber}
                    </option>
                  ))}
                  {Array.from(new Set(rooms.map((r) => r.floor))).map((fl) => (
                    <React.Fragment key={`wr-${fl}`}>
                      <option value={`Floor ${fl} Left Washroom`}>Floor {fl} — Left Wing Washroom</option>
                      <option value={`Floor ${fl} Right Washroom`}>Floor {fl} — Right Wing Washroom</option>
                    </React.Fragment>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  placeholder="e.g., 104"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Description *</label>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the issue clearly so maintenance staff can bring the right tools..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Photo &amp; Video Evidence (Optional — Photo ≤ 10MB, Video ≤ 25MB)
              </label>

              <div className="grid sm:grid-cols-3 gap-2.5 mb-3">
                <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4 text-blue-600" />
                  <span>Upload Photo / Video</span>
                  <input type="file" accept="image/*,video/*" multiple onChange={handleImage} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={() => setCaptureMode("photo")}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-xs font-semibold text-blue-700 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Live Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCaptureMode("video")}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition-colors"
                >
                  <Video className="w-4 h-4" />
                  <span>Record Live Video</span>
                </button>
              </div>

              {!preview && !videoPreview && (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl p-5 cursor-pointer bg-slate-50/70 transition-colors">
                  <ImagePlus className="w-6 h-6 text-blue-600 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-700">
                    Click to upload photo or video, or use live camera buttons above
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    Supports JPG, PNG, WEBP, MP4, WEBM, MOV
                  </span>
                  <input type="file" accept="image/*,video/*" multiple onChange={handleImage} className="hidden" />
                </label>
              )}

              {(preview || videoPreview) && (
                <div className="grid sm:grid-cols-2 gap-3 mt-2">
                  {preview && (
                    <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <div className="flex items-center justify-between mb-1.5 px-1">
                        <span className="text-[11px] font-bold text-slate-600 truncate">
                          Photo: {imageFile?.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(preview);
                            setPreview("");
                            setImageFile(null);
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600"
                          title="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <img src={preview} alt="Photo preview" className="w-full max-h-48 rounded-lg object-contain bg-white" />
                    </div>
                  )}

                  {videoPreview && (
                    <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <div className="flex items-center justify-between mb-1.5 px-1">
                        <span className="text-[11px] font-bold text-slate-600 truncate">
                          Video: {videoFile?.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(videoPreview);
                            setVideoPreview("");
                            setVideoFile(null);
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600"
                          title="Remove video"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <video src={videoPreview} controls className="w-full max-h-48 rounded-lg bg-black" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate("/student/complaints")}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-blue-500/25 disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> {busy ? "Submitting..." : "Submit Complaint"}
            </button>
          </div>
        </form>
      </MaterialTableCard>

      <LiveMediaCaptureModal
        open={Boolean(captureMode)}
        mode={captureMode || "photo"}
        onClose={() => setCaptureMode(null)}
        onCapture={(file, kind) => attachMediaFile(file, kind)}
      />
    </div>
  );
}

export function StudentComplaints() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/complaints", { params: { status, search } })
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status]);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (i) =>
        i.title?.toLowerCase().includes(q) ||
        i.complaintCode?.toLowerCase().includes(q) ||
        i.categoryName?.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle="Track real-time status, assigned maintenance staff, and resolution notes."
        action={
          <button
            type="button"
            onClick={() => navigate("/student/submit-complaint")}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/25"
          >
            <PlusCircle className="w-4 h-4" /> New Complaint
          </button>
        }
      />

      <Alert type="error" message={error} onClose={() => setError("")} />

      <div className="md-card p-4 mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, or category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full sm:w-48 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <MaterialTableCard title="Complaint History" subtitle={`${filtered.length} records`}>
        {loading ? (
          <LoadingSpinner />
        ) : filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No complaints found" description="Try clearing filters or submit a new hostel complaint." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">ID</th>
                  <th className="py-3.5 px-4">Complaint</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Assigned Staff</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{c.complaintCode}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.categoryName} • {formatDateTime(c.createdAt)}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{c.hostelBlock}<br />Rm {c.roomNumber}</td>
                    <td className="py-3.5 px-4"><PriorityBadge priority={c.priority} /></td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{c.assignedStaffName || "Awaiting assignment"}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={c.status} /></td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                      >
                        Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <ComplaintDetailModal open={Boolean(selectedId)} complaintId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

const PURPOSES = [
  "Medical emergency",
  "Hospital visit",
  "College event",
  "Educational trip",
  "Official college activity",
  "Other approved purpose",
];

export function StudentVehicleRequirement() {
  const { user, refreshUnreadCount } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const [form, setForm] = useState({
    studentName: user?.name || "",
    studentIdNumber: user?.studentId || "",
    hostelBlock: user?.hostelBlock || "",
    roomNumber: user?.roomNumber || "",
    purpose: "Hospital visit",
    pickupLocation: "Main Hostel Gate",
    destination: "",
    requiredDate: "",
    requiredTime: "",
    estimatedEndTime: "",
    passengerCount: 1,
    additionalInfo: "",
  });

  const load = () => {
    setLoading(true);
    apiClient
      .get("/vehicle-requests")
      .then((res) => setRequests(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const submitRequest = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const payload = {
        ...form,
        passengerCount: Number(form.passengerCount),
        estimatedEndTime: form.estimatedEndTime || null,
      };
      const { data } = await apiClient.post("/vehicle-requests", payload);
      refreshUnreadCount();
      setSuccess(`Vehicle request ${data.requestCode} submitted and sent for Warden approval.`);
      setShowForm(false);
      setForm((prev) => ({
        ...prev,
        destination: "",
        requiredDate: "",
        requiredTime: "",
        estimatedEndTime: "",
        passengerCount: 1,
        additionalInfo: "",
      }));
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await apiClient.put(`/vehicle-requests/${cancelTarget.id}/cancel`);
      setCancelTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Vehicle Requirement"
        subtitle="Request a college-owned vehicle for medical emergencies, hospital visits, educational trips, or official college activities."
        action={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/25"
          >
            <PlusCircle className="w-4 h-4" /> {showForm ? "Close Form" : "New Vehicle Request"}
          </button>
        }
      />

      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      {showForm && (
        <form onSubmit={submitRequest} className="md-card p-6 mb-7 space-y-4 ring-1 ring-blue-200">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Car className="w-5 h-5 text-blue-600" /> College Vehicle Requirement Form
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name</label>
              <input required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student ID *</label>
              <input required value={form.studentIdNumber} onChange={(e) => setForm({ ...form, studentIdNumber: e.target.value })} placeholder="2026CS1042" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel & Room *</label>
              <div className="grid grid-cols-2 gap-2">
                <input required value={form.hostelBlock} onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })} placeholder="Block" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                <input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} placeholder="Room" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose of Request *</label>
              <select required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Location *</label>
              <input required value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} placeholder="e.g., Block A Main Gate" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Destination *</label>
              <input required value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="e.g., City Civil Hospital" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Date *</label>
              <input required type="date" value={form.requiredDate} onChange={(e) => setForm({ ...form, requiredDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Time *</label>
              <input required type="time" value={form.requiredTime} onChange={(e) => setForm({ ...form, requiredTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Number of Passengers *</label>
              <input required type="number" min={1} max={60} value={form.passengerCount} onChange={(e) => setForm({ ...form, passengerCount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Information</label>
              <textarea rows={2} value={form.additionalInfo} onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })} placeholder="Mention medical urgency, event coordinator name, or return schedule..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/25 disabled:opacity-50">
              {busy ? "Submitting..." : "Submit Vehicle Request"}
            </button>
          </div>
        </form>
      )}

      <MaterialTableCard title="My Vehicle Requests" subtitle={`${requests.length} total requests`}>
        {loading ? (
          <LoadingSpinner />
        ) : requests.length === 0 ? (
          <EmptyState icon={Car} title="No vehicle requests yet" description="Submit a vehicle requirement for medical visits, college events, or official campus trips." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Request ID</th>
                  <th className="py-3.5 px-4">Purpose & Route</th>
                  <th className="py-3.5 px-4">Schedule</th>
                  <th className="py-3.5 px-4">Passengers</th>
                  <th className="py-3.5 px-4">Vehicle / Driver</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{r.requestCode}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{r.purpose}</p>
                      <p className="text-xs text-slate-500">{r.pickupLocation} → {r.destination}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{r.requiredDate}<br />{r.requiredTime}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">{r.passengerCount}</td>
                    <td className="py-3.5 px-4 text-xs">
                      {r.assignedVehicleRegNo ? (
                        <div>
                          <p className="font-semibold text-slate-900">{r.assignedVehicleRegNo} ({r.assignedVehicleType})</p>
                          <p className="text-slate-500">{r.driverName} • {r.driverPhone}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not assigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button type="button" onClick={() => setSelectedReq(r)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-blue-50">
                        Details
                      </button>
                      {["SUBMITTED", "PENDING_APPROVAL", "APPROVED"].includes(r.status) && (
                        <button type="button" onClick={() => setCancelTarget(r)} className="px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={Boolean(selectedReq)} onClose={() => setSelectedReq(null)} title={selectedReq ? `Vehicle Request ${selectedReq.requestCode}` : ""}>
        {selectedReq && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-base">{selectedReq.purpose}</span>
              <StatusBadge status={selectedReq.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div><span className="text-slate-400 block">Pickup</span><strong>{selectedReq.pickupLocation}</strong></div>
              <div><span className="text-slate-400 block">Destination</span><strong>{selectedReq.destination}</strong></div>
              <div><span className="text-slate-400 block">Date & Time</span><strong>{selectedReq.requiredDate} at {selectedReq.requiredTime}</strong></div>
              <div><span className="text-slate-400 block">Passengers</span><strong>{selectedReq.passengerCount}</strong></div>
            </div>
            {selectedReq.additionalInfo && <p className="text-xs text-slate-600"><strong>Notes:</strong> {selectedReq.additionalInfo}</p>}
            {selectedReq.wardenRemarks && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900">
                <strong>Warden Remarks:</strong> {selectedReq.wardenRemarks}
              </div>
            )}
            {selectedReq.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div><strong>Rejection Reason:</strong> {selectedReq.rejectionReason}</div>
              </div>
            )}
            {selectedReq.assignedVehicleRegNo && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
                <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4" /> Assigned Vehicle & Driver Details
                </p>
                <p className="text-emerald-800">
                  <strong>Vehicle:</strong> {selectedReq.assignedVehicleRegNo} — {selectedReq.assignedVehicleType} ({selectedReq.assignedVehicleModel}, Seats: {selectedReq.assignedVehicleCapacity})
                </p>
                <p className="text-emerald-800 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> <strong>Driver:</strong> {selectedReq.driverName} ({selectedReq.driverPhone})
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Vehicle Request"
        message={`Are you sure you want to cancel vehicle request ${cancelTarget?.requestCode}?`}
        confirmLabel="Cancel Request"
        tone="danger"
        busy={busy}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

export function StudentServices() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    requestType: "OUTING_PASS",
    title: "",
    description: "",
    requestedDate: "",
    hostelBlock: user?.hostelBlock || "",
    roomNumber: user?.roomNumber || "",
  });

  const load = () => {
    setLoading(true);
    apiClient
      .get("/service-requests")
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await apiClient.post("/service-requests", {
        ...form,
        requestedDate: form.requestedDate || null,
      });
      setSuccess(`Service request ${data.requestCode} submitted.`);
      setForm((prev) => ({ ...prev, title: "", description: "", requestedDate: "" }));
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Hostel Service Requests" subtitle="Submit room change, gate/outing pass, mess rebate, guest room, or bonafide requests." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={submit} className="md-card p-6 space-y-4 h-fit mt-6">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" /> New Service Request
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Request Type *</label>
            <select value={form.requestType} onChange={(e) => setForm({ ...form, requestType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="OUTING_PASS">Night Out / Gate Pass</option>
              <option value="ROOM_CHANGE">Room Change Request</option>
              <option value="MESS_REBATE">Mess Rebate / Leave</option>
              <option value="GUEST_ROOM">Parent Guest Room</option>
              <option value="BONAFIDE">Hostel Bonafide Certificate</option>
              <option value="OTHER">Other Request</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Weekend home visit pass" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Date</label>
            <input type="date" value={form.requestedDate} onChange={(e) => setForm({ ...form, requestedDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details *</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Provide reason and dates..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/25">
            {busy ? "Submitting..." : "Submit Request"}
          </button>
        </form>

        <div className="lg:col-span-2">
          <MaterialTableCard title="My Service Request History" subtitle={`${items.length} requests`}>
            <div className="p-5">
              {loading ? (
                <LoadingSpinner />
              ) : items.length === 0 ? (
                <EmptyState icon={FileText} title="No service requests" description="Your hostel service requests and warden decisions will appear here." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((sr) => (
                    <div key={sr.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-600">{sr.requestCode}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {sr.requestType.replaceAll("_", " ")}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">{sr.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{sr.description}</p>
                        {sr.wardenRemarks && <p className="text-xs text-blue-700 mt-1">Warden Remarks: {sr.wardenRemarks}</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        <StatusBadge status={sr.status} />
                        <span className="block text-[11px] text-slate-400 mt-1">{formatDateTime(sr.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </MaterialTableCard>
        </div>
      </div>
    </div>
  );
}
