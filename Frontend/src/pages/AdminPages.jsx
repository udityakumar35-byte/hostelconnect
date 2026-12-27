import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Edit,
  History,
  Home,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";
import {
  Alert,
  ConfirmDialog,
  DigitalIdModal,
  EmptyState,
  LoadingSpinner,
  MaterialBarChartCard,
  MaterialTableCard,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UiComponents";

function SpikeAdminIllustration() {
  return (
    <svg viewBox="0 0 220 175" className="w-48 h-40 shrink-0 select-none" aria-hidden="true">
      <ellipse cx="110" cy="158" rx="85" ry="10" fill="#eef4ff" />
      {/* Soft foliage */}
      <path d="M52 152 C38 130, 32 108, 42 88 C52 104, 58 124, 62 152 Z" fill="#cbd5e1" opacity="0.7" />
      <path d="M62 152 C52 128, 56 104, 70 90 C74 110, 72 132, 68 152 Z" fill="#94a3b8" opacity="0.6" />
      {/* Shirt / Torso */}
      <path d="M74 152 C76 118, 92 106, 118 106 C144 106, 160 118, 162 152 Z" fill="#0085db" />
      <path d="M106 106 L118 134 L130 106 Z" fill="#ffffff" />
      <path d="M115 112 L118 136 L121 112 Z" fill="#1e293b" />
      {/* Head & Hair */}
      <circle cx="118" cy="76" r="20" fill="#fde2cc" />
      <path d="M98 73 C98 56, 112 50, 124 52 C136 54, 140 64, 138 74 C132 64, 112 62, 98 73 Z" fill="#f97316" />
      <circle cx="112" cy="76" r="1.8" fill="#334155" />
      <circle cx="124" cy="76" r="1.8" fill="#334155" />
      <path d="M113 83 Q118 87 123 83" stroke="#9a3412" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {/* Laptop */}
      <rect x="84" y="122" width="68" height="36" rx="6" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
      <circle cx="118" cy="140" r="5" fill="#e0f2fe" />
      <circle cx="118" cy="140" r="2.2" fill="#0085db" />
      {/* Floating accent card */}
      <rect x="158" y="48" width="42" height="30" rx="8" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.5" />
      <rect x="166" y="57" width="16" height="4" rx="2" fill="#0085db" />
      <rect x="166" y="65" width="26" height="4" rx="2" fill="#cbd5e1" />
    </svg>
  );
}

export function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [idOpen, setIdOpen] = useState(false);

  const loadDashboard = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    Promise.all([
      apiClient.get("/dashboard/summary"),
      apiClient.get("/complaints"),
      apiClient.get("/vehicles"),
    ])
      .then(([s, c, v]) => {
        setSummary(s.data);
        setRecentComplaints((c.data || []).slice(0, 6));
        setVehicles(v.data || []);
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
  const assignedC = summary?.assignedComplaints ?? 0;
  const inProgC = summary?.inProgressComplaints ?? 0;
  const activeC = pendingC + assignedC + inProgC;
  const resolvedPct = totalC > 0 ? Math.round((resolvedC / totalC) * 100) : 100;
  const activePct = totalC > 0 ? 100 - resolvedPct : 0;

  const totalVeh = summary?.totalVehicles ?? vehicles.length;
  const availVeh = summary?.availableVehicles ?? vehicles.filter((v) => v.status === "AVAILABLE").length;
  const fleetPct = totalVeh > 0 ? Math.round((availVeh / totalVeh) * 100) : 100;

  // Vertical capsule bar entries from live category counts (or status fallback)
  const categoryEntries = Object.entries(summary?.complaintsByCategory || {});
  const barItems = (
    categoryEntries.length > 0
      ? categoryEntries.slice(0, 7).map(([name, val]) => ({ label: name.slice(0, 4), full: name, val }))
      : [
          { label: "Pend", full: "Pending", val: pendingC },
          { label: "Asgn", full: "Assigned", val: assignedC },
          { label: "Prog", full: "In Progress", val: inProgC },
          { label: "Res", full: "Resolved", val: resolvedC },
        ]
  );
  const maxBar = Math.max(...barItems.map((b) => b.val), 1);

  // Multi-segment donut geometry (circumference = 2 * pi * 42 ≈ 263.89)
  const r = 42;
  const circ = 2 * Math.PI * r;
  const statusBuckets = [
    { label: "Resolved", val: resolvedC, color: "#0085db" },
    { label: "In Progress", val: inProgC + assignedC, color: "#38bdf8" },
    { label: "Pending", val: pendingC, color: "#fb923c" },
  ];
  const bucketTotal = statusBuckets.reduce((acc, b) => acc + b.val, 0);
  let cumulative = 0;

  return (
    <div className="space-y-6">
      {/* Top Row: Spike-style 2 Analytics Cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Card 1: Complaints Capsule Bar Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-xs p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Complaints</h2>
              <p className="text-xs text-slate-400 mt-0.5">Category volume across hostels</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {loading ? "—" : totalC}
              </p>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/70 text-[11px] font-bold text-amber-700">
                {resolvedPct}% resolved
              </span>
            </div>
          </div>

          <div className="my-6 flex items-end justify-around gap-3 h-32 px-2">
            {barItems.map((b) => {
              const hPct = Math.max(12, Math.round((b.val / maxBar) * 100));
              return (
                <div key={b.full} className="flex flex-col items-center gap-2 flex-1" title={`${b.full}: ${b.val}`}>
                  <div className="w-3 sm:w-3.5 h-24 rounded-full bg-slate-100 flex items-end overflow-hidden p-0.5">
                    <div
                      className="w-full rounded-full bg-[#0085db] transition-all duration-500"
                      style={{ height: `${b.val === 0 ? 12 : hPct}%`, opacity: b.val === 0 ? 0.25 : 1 }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{b.label}</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-[#0085db]" />
                Resolved Tickets
              </span>
              <span className="font-bold text-slate-800 tabular-nums">{resolvedPct}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500 font-medium">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-300" />
                Active / Pending
              </span>
              <span className="font-bold text-slate-700 tabular-nums">{activePct}%</span>
            </div>
          </div>
        </div>

        {/* Card 2: Multi-Segment Donut + Fleet & Campus */}
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-xs p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Campus &amp; Fleet</h2>
              <p className="text-xs text-slate-400 mt-0.5">Live pipeline &amp; transport readiness</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {loading ? "—" : `${availVeh}/${totalVeh}`}
              </p>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-[11px] font-bold text-emerald-700">
                +{fleetPct}% fleet ready
              </span>
            </div>
          </div>

          <div className="my-4 flex flex-col items-center justify-center">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle cx="55" cy="55" r={r} fill="none" stroke="#f1f5f9" strokeWidth="11" />
                {bucketTotal > 0 ? (
                  statusBuckets.map((seg) => {
                    const segLen = (seg.val / bucketTotal) * circ;
                    const offset = -cumulative;
                    cumulative += segLen;
                    if (seg.val === 0) return null;
                    return (
                      <circle
                        key={seg.label}
                        cx="55"
                        cy="55"
                        r={r}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="11"
                        strokeDasharray={`${segLen} ${circ}`}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                      />
                    );
                  })
                ) : (
                  <circle cx="55" cy="55" r={r} fill="none" stroke="#0085db" strokeWidth="11" strokeDasharray={`${circ * 0.72} ${circ}`} strokeLinecap="round" />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-lg font-extrabold text-slate-900 tabular-nums">{resolvedPct}%</span>
                <span className="text-[10px] font-medium text-slate-400">Resolved</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center pt-2 border-t border-slate-100">
            {summary?.totalStudents ?? 0} Students • {summary?.totalWardens ?? 0} Wardens • {summary?.totalStaff ?? 0} Staff across 3 Hostels
          </p>
        </div>
      </div>

      {/* Middle Full-Width Welcome Card (Spike Admin "Congratulations" style) */}
      <div className="bg-white rounded-2xl border border-slate-200/75 shadow-xs p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="w-full md:max-w-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Welcome back, {user?.name || "Administrator"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {resolvedPct}% complaint resolution rate across Takshila, Tejaswini &amp; Nalanda
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadDashboard(true)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-blue-600" : ""}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setIdOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
              >
                <CreditCard className="w-3.5 h-3.5 text-[#0085db]" />
                ID Card
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-3.5">
            <button
              type="button"
              onClick={() => navigate("/admin/complaints")}
              className="w-full flex items-center gap-3.5 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-[#0085db] transition-colors">
                  {pendingC} pending complaints
                </p>
                <p className="text-xs text-slate-400">Awaiting assignment &amp; triage</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/vehicle-requests")}
              className="w-full flex items-center gap-3.5 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-[#0085db] transition-colors">
                  {summary?.approvedVehicleRequests ?? 0} vehicle requests
                </p>
                <p className="text-xs text-slate-400">Warden-approved &amp; awaiting dispatch</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/complaints")}
              className="w-full flex items-center gap-3.5 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-sky-50 text-[#0085db] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-[#0085db] transition-colors">
                  {resolvedC} resolved complaints
                </p>
                <p className="text-xs text-slate-400">Completed by maintenance team ({activeC} active)</p>
              </div>
            </button>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-center pr-2">
          <SpikeAdminIllustration />
        </div>
      </div>

      {/* Bottom Row: Recent Complaints + Fleet & Quick Navigation */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/75 shadow-xs overflow-hidden min-w-0">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">Recent Hostel Complaints</h3>
              <p className="text-xs text-slate-400 mt-0.5">Latest tickets logged across campus hostels</p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/complaints")}
              className="px-3 py-1.5 rounded-xl bg-[#e6f4ff] text-[#0085db] text-xs font-semibold hover:bg-sky-100 inline-flex items-center gap-1 shrink-0"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {loading ? (
            <LoadingSpinner />
          ) : recentComplaints.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No complaints yet" description="New student complaints will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Ticket</th>
                    <th className="py-3 px-4">Hostel &amp; Room</th>
                    <th className="py-3 px-4">Staff</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <span className="font-mono font-bold text-[#0085db] block">{c.complaintCode}</span>
                        <span className="font-semibold text-slate-800 line-clamp-1">{c.title}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {c.hostelBlock} • Rm {c.roomNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{c.assignedStaffName || "Unassigned"}</td>
                      <td className="py-3 px-5 text-right"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* College Vehicle Fleet Status */}
          <div className="bg-white rounded-2xl border border-slate-200/75 shadow-xs p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">College Fleet</h3>
                <p className="text-xs text-slate-400">Scorpio, 2x Bolero Neo, Mahindra Bolero</p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/admin/vehicles")}
                className="text-xs font-semibold text-[#0085db] hover:underline"
              >
                Manage →
              </button>
            </div>
            <div className="space-y-2.5">
              {vehicles.slice(0, 4).map((v) => (
                <div key={v.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{v.modelName}</p>
                    <p className="text-[11px] font-mono text-slate-400">{v.registrationNumber} • {v.seatingCapacity} seats</p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
              {!loading && vehicles.length === 0 && (
                <p className="text-xs text-slate-400 py-3 text-center">No vehicles found.</p>
              )}
            </div>
          </div>

          {/* Quick Management Tiles */}
          <div className="bg-white rounded-2xl border border-slate-200/75 shadow-xs p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-3">Quick Administration</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: "Hostel Students", to: "/admin/students", icon: Users, bg: "bg-teal-50 text-teal-600" },
                { label: "Manage Wardens", to: "/admin/wardens", icon: UserCheck, bg: "bg-indigo-50 text-indigo-600" },
                { label: "Users & Staff", to: "/admin/users", icon: UserPlus, bg: "bg-sky-50 text-[#0085db]" },
                { label: "Hostels", to: "/admin/hostels", icon: Home, bg: "bg-emerald-50 text-emerald-600" },
                { label: "Analytics", to: "/admin/analytics", icon: BarChart3, bg: "bg-amber-50 text-amber-600" },
              ].map(({ label, to, icon: Icon, bg }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => navigate(to)}
                  className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50/70 flex flex-col items-center text-center gap-2 transition-colors"
                >
                  <div className={`w-9 h-9 rounded-full ${bg} flex items-center justify-center`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DigitalIdModal open={idOpen} onClose={() => setIdOpen(false)} user={user} />
    </div>
  );
}

export function AdminVehicleRequests() {
  const [tab, setTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState("APPROVED");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [assignTarget, setAssignTarget] = useState(null);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/vehicle-requests", { params: { status: statusFilter } }),
      apiClient.get("/vehicles/history"),
    ])
      .then(([r, h]) => {
        setRequests(r.data || []);
        setHistory(h.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  const openAssignModal = async (req) => {
    setAssignTarget(req);
    setSelectedVehicleId("");
    setAssignNotes("");
    setLoadingVehicles(true);
    setError("");
    try {
      const { data } = await apiClient.get("/vehicles/available", {
        params: {
          date: req.requiredDate,
          time: req.requiredTime,
          endTime: req.estimatedEndTime,
          passengers: req.passengerCount,
        },
      });
      setAvailableVehicles(data || []);
    } catch (err) {
      setError(err.message);
      setAvailableVehicles([]);
    } finally {
      setLoadingVehicles(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/vehicle-requests/${assignTarget.id}/assign`, {
        vehicleId: Number(selectedVehicleId),
        assignmentNotes: assignNotes,
      });
      setSuccess(`Vehicle assigned to ${assignTarget.requestCode} and student notified.`);
      setAssignTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const markCompleted = async (req) => {
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/vehicle-requests/${req.id}/complete`);
      setSuccess(`Trip ${req.requestCode} marked COMPLETED.`);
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
        title="Transport & Vehicle Requests"
        subtitle="Assign available college vehicles to Warden-approved requests with capacity and conflict validation."
      />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === "requests" ? "bg-gradient-to-tr from-blue-700 to-blue-500 text-white shadow-sm" : "text-slate-600"}`}
          >
            <Car className="w-4 h-4" /> Vehicle Requests
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === "history" ? "bg-gradient-to-tr from-blue-700 to-blue-500 text-white shadow-sm" : "text-slate-600"}`}
          >
            <History className="w-4 h-4" /> Assignment History ({history.length})
          </button>
        </div>

        {tab === "requests" && (
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="APPROVED">Approved (Ready to Assign)</option>
            <option value="VEHICLE_ASSIGNED">Vehicle Assigned (Active)</option>
            <option value="COMPLETED">Completed</option>
            <option value="ALL">All Requests</option>
            <option value="PENDING_APPROVAL">Pending Warden Approval</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </div>

      {tab === "requests" ? (
        <MaterialTableCard title="Vehicle Dispatch Queue" subtitle={`${requests.length} requests matching filter`}>
          {loading ? (
            <LoadingSpinner />
          ) : requests.length === 0 ? (
            <EmptyState icon={Car} title="No requests in this filter" description="Approved requests forwarded by Wardens will appear here for vehicle assignment." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Code</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Purpose & Route</th>
                    <th className="py-3.5 px-4">Schedule & Pax</th>
                    <th className="py-3.5 px-4">Assigned Vehicle</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{r.requestCode}</td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-slate-900 block">{r.studentName}</strong>
                        <span className="text-slate-500">{r.hostelBlock} Rm {r.roomNumber}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{r.purpose}</p>
                        <p className="text-xs text-slate-500">{r.pickupLocation} → {r.destination}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {r.requiredDate} {r.requiredTime}<br />
                        <strong>{r.passengerCount}</strong> passengers
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {r.assignedVehicleRegNo ? (
                          <div>
                            <strong className="text-slate-900 block">{r.assignedVehicleRegNo} ({r.assignedVehicleModel})</strong>
                            <span className="text-slate-500">{r.driverName} ({r.driverPhone})</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4"><StatusBadge status={r.status} /></td>
                      <td className="py-3.5 px-5 text-right">
                        {r.status === "APPROVED" && (
                          <button type="button" onClick={() => openAssignModal(r)} className="px-3 py-1.5 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold shadow-xs">
                            Assign Vehicle
                          </button>
                        )}
                        {r.status === "VEHICLE_ASSIGNED" && (
                          <button type="button" disabled={busy} onClick={() => markCompleted(r)} className="px-3 py-1.5 rounded-lg bg-gradient-to-tr from-emerald-600 to-emerald-500 text-white text-xs font-semibold shadow-xs">
                            Mark Completed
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
      ) : (
        <MaterialTableCard title="Vehicle Assignment History" subtitle="Complete audit trail of dispatched college trips" tone="slate">
          {history.length === 0 ? (
            <EmptyState icon={History} title="No vehicle assignment history" description="Completed and active vehicle assignments will be logged here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Request</th>
                    <th className="py-3.5 px-4">Student & Destination</th>
                    <th className="py-3.5 px-4">Vehicle & Driver</th>
                    <th className="py-3.5 px-4">Trip Schedule</th>
                    <th className="py-3.5 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{h.requestCode}</td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-slate-900 block">{h.studentName} — {h.purpose}</strong>
                        <span className="text-slate-500">To: {h.destination}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-slate-900 block">{h.vehicleRegNo} ({h.vehicleType})</strong>
                        <span className="text-slate-500">{h.driverName} • {h.driverPhone}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{h.tripDate} ({h.startTime} - {h.endTime})</td>
                      <td className="py-3.5 px-5"><StatusBadge status={h.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </MaterialTableCard>
      )}

      <Modal open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title={`Assign Vehicle — ${assignTarget?.requestCode}`}>
        {assignTarget && (
          <form onSubmit={handleAssign} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><strong>Student:</strong> {assignTarget.studentName} ({assignTarget.hostelBlock} Rm {assignTarget.roomNumber})</p>
              <p><strong>Route:</strong> {assignTarget.pickupLocation} → {assignTarget.destination}</p>
              <p><strong>Schedule:</strong> {assignTarget.requiredDate} at {assignTarget.requiredTime} • <strong>Passengers:</strong> {assignTarget.passengerCount}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Available Vehicles (Capacity ≥ {assignTarget.passengerCount}, No Time Overlap) *
              </label>
              {loadingVehicles ? (
                <LoadingSpinner text="Checking vehicle availability..." />
              ) : availableVehicles.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  No available vehicles match the passenger capacity ({assignTarget.passengerCount}) without overlapping bookings for this slot.
                </div>
              ) : (
                <select required value={selectedVehicleId} onChange={(e) => setSelectedVehicleId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="">Select available vehicle & driver</option>
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} — {v.modelName} ({v.vehicleType}) • Seats: {v.seatingCapacity} • Driver: {v.driverName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Notes</label>
              <textarea rows={2} value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} placeholder="Reporting instructions for student and driver..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button type="submit" disabled={busy || availableVehicles.length === 0} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold disabled:opacity-50">
                {busy ? "Assigning..." : "Confirm Assignment"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function AdminVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const emptyForm = {
    registrationNumber: "",
    vehicleType: "SUV",
    modelName: "",
    seatingCapacity: 7,
    driverName: "",
    driverPhone: "",
    driverLicense: "",
    status: "AVAILABLE",
    notes: "",
  };
  const [form, setForm] = useState(emptyForm);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/vehicles")
      .then((res) => setVehicles(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditId(v.id);
    setForm({
      registrationNumber: v.registrationNumber || "",
      vehicleType: v.vehicleType || "SUV",
      modelName: v.modelName || "",
      seatingCapacity: v.seatingCapacity || 7,
      driverName: v.driverName || "",
      driverPhone: v.driverPhone || "",
      driverLicense: v.driverLicense || "",
      status: v.status || "AVAILABLE",
      notes: v.notes || "",
    });
    setModalOpen(true);
  };

  const saveVehicle = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = { ...form, seatingCapacity: Number(form.seatingCapacity) };
      if (editId) {
        await apiClient.put(`/vehicles/${editId}`, payload);
        setSuccess("Vehicle details updated.");
      } else {
        await apiClient.post("/vehicles", payload);
        setSuccess("Vehicle added to hostel fleet.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await apiClient.delete(`/vehicles/${deleteTarget.id}`);
      setDeleteTarget(null);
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
        title="College Vehicle Fleet"
        subtitle="Manage college-owned vehicles (Mahindra Scorpio, 2x Mahindra Bolero Neo, Mahindra Bolero), capacities, and drivers."
        action={
          <button type="button" onClick={openCreate} className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25">
            <Plus className="w-4 h-4" /> Add Vehicle
          </button>
        }
      />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <MaterialTableCard title="Registered College Vehicles" subtitle={`${vehicles.length} vehicles in fleet`}>
        {loading ? (
          <LoadingSpinner />
        ) : vehicles.length === 0 ? (
          <EmptyState icon={Truck} title="No vehicles registered" description="Add college vehicles to assign them to approved requests." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Registration</th>
                  <th className="py-3.5 px-4">Vehicle Model & Type</th>
                  <th className="py-3.5 px-4">Capacity</th>
                  <th className="py-3.5 px-4">Driver Info</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-700">{v.registrationNumber}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{v.modelName || v.vehicleType}</p>
                      <p className="text-xs text-slate-500">{v.vehicleType}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">{v.seatingCapacity} seats</td>
                    <td className="py-3.5 px-4 text-xs">
                      <strong className="text-slate-900 block">{v.driverName}</strong>
                      <span className="text-slate-500">{v.driverPhone} {v.driverLicense ? `• ${v.driverLicense}` : ""}</span>
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={v.status} /></td>
                    <td className="py-3.5 px-5 text-right space-x-1.5">
                      <button type="button" onClick={() => openEdit(v)} className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"><Edit className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setDeleteTarget(v)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? "Edit Vehicle" : "Add College Vehicle"}>
        <form onSubmit={saveVehicle} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number *</label>
              <input required value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} placeholder="CG-04-HC-1005" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type *</label>
              <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="SUV">SUV</option>
                <option value="VAN">VAN</option>
                <option value="AMBULANCE">AMBULANCE</option>
                <option value="SEDAN">SEDAN</option>
                <option value="MINI_BUS">MINI BUS</option>
                <option value="BUS">BUS</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Model Name</label>
              <input value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} placeholder="Mahindra Scorpio / Bolero Neo" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seating Capacity *</label>
              <input required type="number" min={1} max={60} value={form.seatingCapacity} onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Driver Name *</label>
              <input required value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Driver Phone *</label>
              <input required value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Driver License</label>
              <input value={form.driverLicense} onChange={(e) => setForm({ ...form, driverLicense: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Saving..." : "Save Vehicle"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Vehicle"
        message={`Remove vehicle ${deleteTarget?.registrationNumber} from the fleet?`}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const emptyForm = {
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "STAFF",
    studentId: "",
    employeeId: "",
    hostelBlock: "",
    roomNumber: "",
    specialty: "",
    officeRoom: "",
    active: true,
  };
  const [form, setForm] = useState(emptyForm);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/admin/users", { params: { role: roleFilter } }),
      apiClient.get("/hostels").catch(() => ({ data: [] })),
    ])
      .then(([uRes, hRes]) => {
        setUsers(uRes.data || []);
        setHostels(hRes.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [roleFilter]);

  const openCreate = (defaultRole = "STAFF") => {
    setEditId(null);
    setForm({ ...emptyForm, role: defaultRole });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditId(u.id);
    setForm({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      password: "",
      role: u.role || "STUDENT",
      studentId: u.studentId || "",
      employeeId: u.employeeId || "",
      hostelBlock: u.hostelBlock || "",
      roomNumber: u.roomNumber || "",
      specialty: u.specialty || "",
      active: u.active !== false,
    });
    setModalOpen(true);
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (editId) {
        await apiClient.put(`/admin/users/${editId}`, form);
        setSuccess("User account updated.");
      } else {
        await apiClient.post("/admin/users", form);
        setSuccess("New account created.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await apiClient.delete(`/admin/users/${deleteTarget.id}`);
      setDeleteTarget(null);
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
        title="Users, Wardens & Staff Management"
        subtitle="Create and manage accounts across Student, Warden, Maintenance Staff, and Admin roles."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={() => openCreate("WARDEN")} className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-500/25">
              <UserCheck className="w-4 h-4" /> Add Warden
            </button>
            <button type="button" onClick={() => openCreate("STAFF")} className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25">
              <UserPlus className="w-4 h-4" /> Create Account
            </button>
          </div>
        }
      />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="md-card p-4 mb-6 flex justify-between items-center">
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="ALL">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="WARDEN">Wardens</option>
          <option value="STAFF_MANAGER">Staff Managers</option>
          <option value="STAFF">Maintenance Staff</option>
          <option value="ADMIN">Administrators</option>
        </select>
        <span className="text-xs font-medium text-slate-500">{users.length} accounts</span>
      </div>

      <MaterialTableCard title="Accounts Directory" subtitle={`${users.length} users in selected role`}>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">ID / Assignment</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email} • {u.phone || "No phone"}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">{u.role}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {u.role === "STUDENT" && `${u.studentId || "—"} • ${u.hostelBlock || "—"} Rm ${u.roomNumber || "—"}`}
                      {u.role === "WARDEN" && `${u.employeeId || "—"} • ${u.hostelBlock || "All Hostels"}`}
                      {(u.role === "STAFF" || u.role === "STAFF_MANAGER") && `${u.employeeId || "—"} • ${u.specialty || "General"}`}
                      {u.role === "ADMIN" && (u.employeeId || "System Admin")}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.active !== false ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                        {u.active !== false ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1.5">
                      <button type="button" onClick={() => openEdit(u)} className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"><Edit className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setDeleteTarget(u)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? "Edit User Account" : "Create User Account"}>
        <form onSubmit={saveUser} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input required disabled={Boolean(editId)} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (optional for no-phone staff)</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="STUDENT">STUDENT</option>
                <option value="WARDEN">WARDEN</option>
                <option value="STAFF_MANAGER">STAFF MANAGER (SUPERVISOR)</option>
                <option value="STAFF">MAINTENANCE STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{editId ? "New Password (optional)" : "Password *"}</label>
              <input required={!editId} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{form.role === "STUDENT" ? "Student ID" : "Employee ID"}</label>
              <input
                value={form.role === "STUDENT" ? form.studentId : form.employeeId}
                onChange={(e) =>
                  setForm(
                    form.role === "STUDENT"
                      ? { ...form, studentId: e.target.value }
                      : { ...form, employeeId: e.target.value }
                  )
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            {(form.role === "STUDENT" || form.role === "WARDEN") && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Hostel</label>
                {hostels.length > 0 ? (
                  <select
                    value={form.hostelBlock}
                    onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">{form.role === "WARDEN" ? "All Hostels" : "Select hostel"}</option>
                    {hostels.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input value={form.hostelBlock} onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })} placeholder="Takshila Hostel" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                )}
              </div>
            )}
            {form.role === "STUDENT" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number</label>
                <input value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            )}
            {(form.role === "STAFF" || form.role === "STAFF_MANAGER") && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Specialty / Department</label>
                <input value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="Electricity / Plumbing / Supervisor" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Account active
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Saving..." : "Save Account"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User"
        message={`Delete account ${deleteTarget?.name} (${deleteTarget?.email})?`}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function AdminWardens() {
  const [wardens, setWardens] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const emptyWarden = {
    name: "",
    email: "",
    phone: "",
    password: "",
    employeeId: "",
    hostelBlock: "",
    officeRoom: "",
    active: true,
  };
  const [form, setForm] = useState(emptyWarden);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/admin/wardens"),
      apiClient.get("/hostels").catch(() => ({ data: [] })),
    ])
      .then(([wRes, hRes]) => {
        setWardens(wRes.data || []);
        setHostels(hRes.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditId(null);
    setForm(emptyWarden);
    setModalOpen(true);
  };

  const openEdit = (w) => {
    setEditId(w.id);
    setForm({
      name: w.name || "",
      email: w.email || "",
      phone: w.phone || "",
      password: "",
      employeeId: w.employeeId || "",
      hostelBlock: w.hostelBlock || "",
      officeRoom: "",
      active: w.active !== false,
    });
    setModalOpen(true);
  };

  const saveWarden = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const payload = { ...form, role: "WARDEN" };
      if (editId) {
        await apiClient.put(`/admin/users/${editId}`, payload);
        setSuccess("Warden account updated.");
      } else {
        await apiClient.post("/admin/wardens", payload);
        setSuccess(`Warden "${form.name.trim()}" added successfully.`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (w) => {
    try {
      await apiClient.put(`/admin/users/${w.id}`, {
        role: "WARDEN",
        active: w.active === false,
      });
      setSuccess(`Warden ${w.name} marked ${w.active === false ? "ACTIVE" : "DISABLED"}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiClient.delete(`/admin/users/${deleteTarget.id}`);
      setSuccess(`Warden ${deleteTarget.name} removed.`);
      setDeleteTarget(null);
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
        title="Hostel Wardens Management"
        subtitle="Add new hostel wardens, assign them to hostels, and manage warden access."
        action={
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <UserCheck className="w-4 h-4" /> Add Warden
          </button>
        }
      />

      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <MaterialTableCard
        title="Registered Hostel Wardens"
        subtitle={`${wardens.length} warden account${wardens.length === 1 ? "" : "s"}`}
      >
        {loading ? (
          <LoadingSpinner />
        ) : wardens.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No wardens found"
            description="Click 'Add Warden' above to register a hostel warden and assign a hostel."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Warden</th>
                  <th className="py-3.5 px-4">Employee ID</th>
                  <th className="py-3.5 px-4">Assigned Hostel</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {wardens.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{w.name}</p>
                      <p className="text-xs text-slate-500">{w.email} • {w.phone || "No phone"}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-600">
                      {w.employeeId || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 font-medium">
                      {w.hostelBlock || "All Hostels"}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleActive(w)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          w.active !== false
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                        title="Click to toggle active status"
                      >
                        {w.active !== false ? "ACTIVE" : "DISABLED"}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(w)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                        title="Edit warden"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(w)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete warden"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? "Edit Warden" : "Add New Hostel Warden"}>
        <form onSubmit={saveWarden} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Warden Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Dr. Kavita Joshi"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                required
                disabled={Boolean(editId)}
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="warden.nalanda@hostelconnect.edu"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {editId ? "New Password (optional)" : "Password *"}
              </label>
              <input
                required={!editId}
                minLength={6}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Hostel</label>
              {hostels.length > 0 ? (
                <select
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">All Hostels</option>
                  {hostels.map((h) => (
                    <option key={h.id} value={h.name}>
                      {h.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })}
                  placeholder="Takshila Hostel"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee ID (optional)</label>
              <input
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                placeholder="Auto-generated if blank (WRD-...)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Office Room (optional)</label>
              <input
                value={form.officeRoom}
                onChange={(e) => setForm({ ...form, officeRoom: e.target.value })}
                placeholder="e.g., G-02"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Warden account active
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold"
            >
              {busy ? "Saving..." : editId ? "Save Changes" : "Add Warden"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Warden"
        message={`Delete warden account ${deleteTarget?.name} (${deleteTarget?.email})?`}
        confirmLabel="Delete Warden"
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function AdminHostelsAndCategories() {
  const [hostels, setHostels] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hostelForm, setHostelForm] = useState({ name: "", code: "", type: "BOYS", totalFloors: 2, totalRooms: 14, washroomsPerFloor: 2, facilities: "Left & Right Wing: 2 Washrooms per floor", wardenName: "", contactPhone: "" });
  const [catForm, setCatForm] = useState({ name: "", description: "", defaultSlaHours: 24 });
  const [roomModalHostel, setRoomModalHostel] = useState(null);
  const [hostelRooms, setHostelRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const load = () => {
    Promise.all([apiClient.get("/hostels"), apiClient.get("/categories")])
      .then(([h, c]) => {
        setHostels(h.data || []);
        setCategories(c.data || []);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const openRoomMap = async (hostel) => {
    setRoomModalHostel(hostel);
    setLoadingRooms(true);
    try {
      const { data } = await apiClient.get("/rooms", { params: { hostelId: hostel.id } });
      setHostelRooms(data || []);
    } catch (err) {
      setError(err.message);
      setHostelRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  };

  const addHostel = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/hostels", {
        ...hostelForm,
        totalFloors: Number(hostelForm.totalFloors),
        totalRooms: Number(hostelForm.totalRooms),
        washroomsPerFloor: Number(hostelForm.washroomsPerFloor),
      });
      setSuccess("Hostel added.");
      setHostelForm({ name: "", code: "", type: "BOYS", totalFloors: 2, totalRooms: 14, washroomsPerFloor: 2, facilities: "Left & Right Wing: 2 Washrooms per floor", wardenName: "", contactPhone: "" });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/categories", catForm);
      setSuccess("Complaint category added.");
      setCatForm({ name: "", description: "", defaultSlaHours: 24 });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const floorsGrouped = hostelRooms.reduce((acc, r) => {
    const fl = r.floor || 1;
    if (!acc[fl]) acc[fl] = [];
    acc[fl].push(r);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader title="Hostels & Complaint Categories" subtitle="Configure campus hostels, floor & room layouts, washroom wings, and complaint categories." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid lg:grid-cols-2 gap-6">
        <MaterialTableCard title="Campus Hostels" subtitle={`${hostels.length} configured hostels`}>
          <div className="p-6 space-y-5">
            <form onSubmit={addHostel} className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <input required value={hostelForm.name} onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })} placeholder="Hostel Name" className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <input required value={hostelForm.code} onChange={(e) => setHostelForm({ ...hostelForm, code: e.target.value })} placeholder="Code" className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <select value={hostelForm.type} onChange={(e) => setHostelForm({ ...hostelForm, type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                <option value="BOYS">Boys Hostel</option>
                <option value="GIRLS">Girls Hostel</option>
                <option value="CO_ED">Co-Ed</option>
              </select>
              <input value={hostelForm.wardenName} onChange={(e) => setHostelForm({ ...hostelForm, wardenName: e.target.value })} placeholder="Warden Name" className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <button type="submit" className="col-span-2 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">Add Hostel</button>
            </form>

            <div className="divide-y divide-slate-100">
              {hostels.map((h) => (
                <div key={h.id} className="py-3.5 flex items-start justify-between gap-3 text-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5"><Building2 className="w-4 h-4" /></div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-slate-900">{h.name}</strong>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">{h.type}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {h.totalFloors} Floors • {h.totalRooms} Rooms • {h.washroomsPerFloor || 2} Washrooms/Floor (Left & Right)
                      </p>
                      {h.floorSummary && <p className="text-[11px] text-slate-400 mt-0.5">{h.floorSummary}</p>}
                      <p className="text-[11px] text-slate-500 mt-0.5">Warden: {h.wardenName || "Unassigned"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openRoomMap(h)}
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                    >
                      Rooms
                    </button>
                    <button type="button" onClick={() => apiClient.delete(`/hostels/${h.id}`).then(load).catch((e) => setError(e.message))} className="p-1.5 text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </MaterialTableCard>

        <MaterialTableCard title="Complaint Categories" subtitle={`${categories.length} active categories`} tone="indigo">
          <div className="p-6 space-y-5">
            <form onSubmit={addCategory} className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Category Name" className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <input type="number" min={1} value={catForm.defaultSlaHours} onChange={(e) => setCatForm({ ...catForm, defaultSlaHours: e.target.value })} placeholder="SLA Hours" className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} placeholder="Description" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
              <button type="submit" className="col-span-2 py-2 rounded-xl bg-gradient-to-tr from-indigo-700 to-blue-600 text-white text-xs font-semibold">Add Category</button>
            </form>

            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {categories.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center"><Shield className="w-4 h-4" /></div>
                    <div>
                      <strong className="text-slate-900">{c.name}</strong> <span className="text-xs text-slate-400">({c.defaultSlaHours}h SLA)</span>
                      <p className="text-xs text-slate-500">{c.description}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => apiClient.delete(`/categories/${c.id}`).then(load).catch((e) => setError(e.message))} className="p-1.5 text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </MaterialTableCard>
      </div>

      <Modal open={Boolean(roomModalHostel)} onClose={() => setRoomModalHostel(null)} title={roomModalHostel ? `${roomModalHostel.name} — Floor & Room Map` : ""}>
        {roomModalHostel && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 flex flex-wrap justify-between gap-2">
              <span><strong>Type:</strong> {roomModalHostel.type}</span>
              <span><strong>Total Rooms:</strong> {hostelRooms.length}</span>
              <span><strong>Washrooms:</strong> {roomModalHostel.facilities || "Left & Right Wing (2 Washrooms/floor)"}</span>
            </div>
            {loadingRooms ? (
              <LoadingSpinner />
            ) : (
              <div className="space-y-4">
                {Object.keys(floorsGrouped)
                  .sort((a, b) => Number(a) - Number(b))
                  .map((floor) => (
                    <div key={floor} className="border border-slate-200 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-slate-900">Floor {floor} ({floorsGrouped[floor].length} Rooms)</h4>
                        <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                          Left Washroom + Right Washroom
                        </span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                        {floorsGrouped[floor].map((r) => (
                          <div key={r.id} className="px-2 py-2 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <span className="text-xs font-bold text-slate-800 block">{r.roomNumber}</span>
                            <span className="text-[10px] text-emerald-600 font-semibold">{r.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function AdminAnalytics() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/dashboard/summary")
      .then((res) => setSummary(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const renderBars = (mapObj) => {
    const entries = Object.entries(mapObj || {});
    if (entries.length === 0) return <p className="text-xs text-slate-400">No data recorded yet.</p>;
    const max = Math.max(...entries.map(([, v]) => v), 1);
    return (
      <div className="space-y-3">
        {entries.map(([k, v]) => (
          <div key={k}>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>{k.replaceAll("_", " ")}</span>
              <span className="font-bold text-slate-900 tabular-nums">{v}</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full" style={{ width: `${Math.round((v / max) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const totalC = summary?.totalComplaints || 0;
  const resolvedC = summary?.resolvedComplaints || 0;
  const resolutionRate = totalC > 0 ? Math.round((resolvedC / totalC) * 100) : 0;

  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Live operational metrics across hostel complaints and college vehicle utilization." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
        <StatCard label="Resolution Rate" value={`${resolutionRate}%`} icon={CheckCircle2} tone="emerald" hint={`${resolvedC} of ${totalC} resolved`} />
        <StatCard label="Open Complaints" value={(summary?.pendingComplaints || 0) + (summary?.assignedComplaints || 0) + (summary?.inProgressComplaints || 0)} icon={Clock} tone="amber" />
        <StatCard label="Total Vehicle Trips" value={summary?.totalVehicleRequests ?? 0} icon={Car} tone="blue" hint={`${summary?.completedVehicleRequests ?? 0} completed`} />
        <StatCard label="Fleet Available" value={`${summary?.availableVehicles ?? 0}/${summary?.totalVehicles ?? 0}`} icon={Truck} tone="indigo" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-7">
        <MaterialBarChartCard title="Complaints by Category" subtitle="Visual category comparison" dataMap={summary?.complaintsByCategory} tone="blue" />
        <MaterialBarChartCard title="Complaints by Hostel" subtitle="Takshila, Tejaswini & Nalanda demand" dataMap={summary?.complaintsByBlock} tone="emerald" />
        <MaterialBarChartCard title="Complaints by Status" subtitle="Workflow stage distribution" dataMap={summary?.complaintsByStatus} tone="slate" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="md-card p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Detailed Category Breakdown</h3>
          {renderBars(summary?.complaintsByCategory)}
        </div>
        <div className="md-card p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Detailed Hostel Breakdown</h3>
          {renderBars(summary?.complaintsByBlock)}
        </div>
        <div className="md-card p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Detailed Status Breakdown</h3>
          {renderBars(summary?.complaintsByStatus)}
        </div>
      </div>
    </div>
  );
}
