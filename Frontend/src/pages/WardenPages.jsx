import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileText,
  Megaphone,
  Pin,
  Plus,
  QrCode,
  Search,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/client";
import ComplaintDetailModal from "../components/ComplaintDetailModal";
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

export function WardenDashboard() {
  const { user, unreadCount } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [pendingVehicles, setPendingVehicles] = useState([]);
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
      apiClient.get("/vehicle-requests", { params: { status: "PENDING_APPROVAL" } }),
    ])
      .then(([s, c, v]) => {
        setSummary(s.data);
        setRecentComplaints((c.data || []).slice(0, 6));
        setPendingVehicles((v.data || []).slice(0, 5));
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
  const resolvedPct = totalC > 0 ? Math.round((resolvedC / totalC) * 100) : 100;
  const pendingPct = totalC > 0 ? Math.round((pendingC / totalC) * 100) : 0;
  const totalV = summary?.totalVehicleRequests ?? 0;
  const pendingV = summary?.pendingVehicleRequests ?? 0;
  const reviewedVPct = totalV > 0 ? Math.round(((totalV - pendingV) / totalV) * 100) : 100;

  return (
    <div>
      <CampusGreetingHero
        user={user}
        subtitle={`Hostel Warden • ${user?.hostelBlock || "Takshila, Tejaswini & Nalanda"}`}
        bannerTag="Warden Command • Takshila • Tejaswini • Nalanda"
        onOpenIdCard={() => setIdOpen(true)}
        rightActions={
          <button
            type="button"
            onClick={() => navigate("/warden/announcements")}
            className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <Megaphone className="w-4 h-4" /> Post Notice
          </button>
        }
      />

      <RingSection title="Hostel Operations" onRefresh={() => loadDashboard(true)} refreshing={refreshing}>
        <CircularRingCard
          label="Resolved Rate"
          valueText={loading ? "—" : `${resolvedPct}%`}
          percent={resolvedPct}
          subText={`${resolvedC} of ${totalC} complaints`}
          color="#16a34a"
        />
        <CircularRingCard
          label="Pending Queue"
          valueText={loading ? "—" : `${pendingC}`}
          percent={pendingPct}
          subText={`${summary?.inProgressComplaints ?? 0} in progress`}
          color="#f59e0b"
        />
        <CircularRingCard
          label="Vehicle Reviews"
          valueText={loading ? "—" : `${reviewedVPct}%`}
          percent={reviewedVPct}
          subText={`${pendingV} awaiting approval`}
          color="#0d9488"
        />
      </RingSection>

      <QuickActionGrid
        title="Warden Actions"
        items={[
          { label: "All Complaints", icon: ClipboardList, onClick: () => navigate("/warden/complaints"), badge: pendingC, tone: "blue" },
          { label: "Vehicle Requests", icon: Car, onClick: () => navigate("/warden/vehicle-requests"), badge: pendingV, tone: "indigo" },
          { label: "Leave Approvals", icon: CalendarCheck, onClick: () => navigate("/warden/leave-applications"), badge: summary?.pendingLeaveApplications ?? 0, tone: "emerald" },
          { label: "Hostel Students", icon: UserCheck, onClick: () => navigate("/warden/students"), badge: summary?.totalStudents ?? 0, tone: "indigo" },
          { label: "Verify Leave Pass", icon: QrCode, onClick: () => navigate("/verify-leave"), tone: "slate" },
          { label: "Student Requests", icon: FileText, onClick: () => navigate("/warden/service-requests"), badge: summary?.pendingServiceRequests ?? 0, tone: "amber" },
          { label: "Announcements", icon: Megaphone, onClick: () => navigate("/warden/announcements"), tone: "emerald" },
          { label: "Notifications", icon: CheckCircle2, onClick: () => navigate("/notifications"), badge: unreadCount, tone: "blue" },
        ]}
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <MaterialTableCard
          title="Recent Student Complaints"
          subtitle="Latest issues reported across hostels"
          headerRight={
            <button type="button" onClick={() => navigate("/warden/complaints")} className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold">
              Manage All
            </button>
          }
        >
          <div className="p-5">
            {loading ? (
              <LoadingSpinner />
            ) : recentComplaints.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No complaints yet" description="New student complaints will appear here." />
            ) : (
              <div className="divide-y divide-slate-100">
                {recentComplaints.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600">{c.complaintCode}</span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.studentName} • {c.hostelBlock} Rm {c.roomNumber}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={c.status} />
                      <button type="button" onClick={() => setSelectedId(c.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50">
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </MaterialTableCard>

        <MaterialTableCard
          title="Pending Vehicle Requests"
          subtitle="Requests awaiting warden approval"
          tone="indigo"
          headerRight={
            <button type="button" onClick={() => navigate("/warden/vehicle-requests")} className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold">
              Review All
            </button>
          }
        >
          <div className="p-5">
            {loading ? (
              <LoadingSpinner />
            ) : pendingVehicles.length === 0 ? (
              <EmptyState icon={Car} title="No pending vehicle requests" description="Student requests awaiting warden approval will appear here." />
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingVehicles.map((v) => (
                  <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-blue-600">{v.requestCode}</span>
                      <p className="text-sm font-semibold text-slate-900">{v.purpose} — {v.studentName}</p>
                      <p className="text-xs text-slate-500">{v.requiredDate} {v.requiredTime} • {v.passengerCount} pax → {v.destination}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/warden/vehicle-requests")}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 shrink-0"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </MaterialTableCard>
      </div>

      <ComplaintDetailModal open={Boolean(selectedId)} complaintId={selectedId} onClose={() => setSelectedId(null)} />
      <DigitalIdModal open={idOpen} onClose={() => setIdOpen(false)} user={user} />
    </div>
  );
}

export function WardenComplaints() {
  const [items, setItems] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [assignModal, setAssignModal] = useState(null);
  const [assignStaffId, setAssignStaffId] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");

  const [statusModal, setStatusModal] = useState(null);
  const [newStatus, setNewStatus] = useState("IN_PROGRESS");
  const [statusRemarks, setStatusRemarks] = useState("");

  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/complaints", { params: { status } }),
      apiClient.get("/warden/staff"),
    ])
      .then(([c, s]) => {
        setItems(c.data || []);
        setStaffList(s.data || []);
      })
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
        i.studentName?.toLowerCase().includes(q) ||
        i.categoryName?.toLowerCase().includes(q)
    );
  }, [items, search]);

  const submitAssign = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/complaints/${assignModal.id}/assign`, {
        staffId: Number(assignStaffId),
        remarks: assignRemarks,
      });
      setSuccess(`Assigned ${assignModal.complaintCode} to maintenance staff.`);
      setAssignModal(null);
      setAssignStaffId("");
      setAssignRemarks("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitStatus = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/complaints/${statusModal.id}/status`, {
        status: newStatus,
        remarks: statusRemarks,
      });
      setSuccess(`Updated ${statusModal.complaintCode} status to ${newStatus}.`);
      setStatusModal(null);
      setStatusRemarks("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReject = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/complaints/${rejectModal.id}/reject`, { reason: rejectReason });
      setSuccess(`Complaint ${rejectModal.complaintCode} rejected.`);
      setRejectModal(null);
      setRejectReason("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="All Hostel Complaints" subtitle="Inspect details and photos, assign maintenance staff, update status, or reject invalid complaints." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="md-card p-4 mb-6 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, student, category..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-48 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <MaterialTableCard title="Complaints Directory" subtitle={`${filtered.length} matching records`}>
        {loading ? (
          <LoadingSpinner />
        ) : filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No matching complaints" description="Complaints submitted by students will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-4">Complaint</th>
                  <th className="py-3.5 px-4">Student / Room</th>
                  <th className="py-3.5 px-4">Staff</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{c.complaintCode}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500">{c.categoryName}</span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <strong className="text-slate-900 block">{c.studentName}</strong>
                      {c.hostelBlock} • Rm {c.roomNumber}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{c.assignedStaffName || "Unassigned"}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={c.status} /></td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => setSelectedId(c.id)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                          View
                        </button>
                        {c.status !== "RESOLVED" && c.status !== "REJECTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setAssignModal(c);
                                setAssignStaffId(c.assignedStaffId || "");
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold shadow-xs"
                            >
                              Assign
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModal(c);
                                setNewStatus(c.status);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                            >
                              Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectModal(c)}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <ComplaintDetailModal open={Boolean(selectedId)} complaintId={selectedId} onClose={() => setSelectedId(null)} />

      <Modal open={Boolean(assignModal)} onClose={() => setAssignModal(null)} title={`Assign Staff — ${assignModal?.complaintCode}`} maxWidth="max-w-md">
        <form onSubmit={submitAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Maintenance Staff *</label>
            <select required value={assignStaffId} onChange={(e) => setAssignStaffId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="">Choose staff member</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.specialty}){!s.phone ? " [No Phone]" : ""} — {s.activeTasks} active tasks
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Warden Instructions / Remarks</label>
            <textarea rows={3} value={assignRemarks} onChange={(e) => setAssignRemarks(e.target.value)} placeholder="Priority repair instructions..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Assigning..." : "Confirm Assignment"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(statusModal)} onClose={() => setStatusModal(null)} title={`Update Status — ${statusModal?.complaintCode}`} maxWidth="max-w-md">
        <form onSubmit={submitStatus} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Status *</label>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="PENDING">PENDING</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
            <textarea rows={3} value={statusRemarks} onChange={(e) => setStatusRemarks(e.target.value)} placeholder="Add update or resolution note..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStatusModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rejectModal)} onClose={() => setRejectModal(null)} title={`Reject Complaint — ${rejectModal?.complaintCode}`} maxWidth="max-w-md">
        <form onSubmit={submitReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason *</label>
            <textarea required rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Provide a clear reason for rejecting this complaint..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
              {busy ? "Rejecting..." : "Reject Complaint"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function WardenVehicleRequests() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [approveModal, setApproveModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/vehicle-requests", { params: { status } })
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status]);

  const handleApprove = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/vehicle-requests/${approveModal.id}/approve`, { remarks, forwardToAdmin: true });
      setSuccess(`Request ${approveModal.requestCode} approved and forwarded to Transport Administrator.`);
      setApproveModal(null);
      setRemarks("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/vehicle-requests/${rejectModal.id}/reject`, { rejectionReason: reason });
      setSuccess(`Request ${rejectModal.requestCode} rejected.`);
      setRejectModal(null);
      setReason("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Vehicle Requests Review" subtitle="Review student vehicle requirements, approve & forward to Transport Admin, or reject with reasons." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="md-card p-4 mb-6 flex justify-between items-center">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="ALL">All Vehicle Requests</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved (Forwarded)</option>
          <option value="VEHICLE_ASSIGNED">Vehicle Assigned</option>
          <option value="COMPLETED">Completed</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <span className="text-xs font-medium text-slate-500">{items.length} requests</span>
      </div>

      <MaterialTableCard title="Student Vehicle Requests" subtitle="Verify purpose and forward approved trips">
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState icon={Car} title="No vehicle requests" description="Student vehicle requests will appear here for warden verification." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Request ID</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Purpose & Route</th>
                  <th className="py-3.5 px-4">Date & Pax</th>
                  <th className="py-3.5 px-4">Status / Assignment</th>
                  <th className="py-3.5 px-5 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{r.requestCode}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <strong className="text-slate-900 block">{r.studentName}</strong>
                      <span className="text-slate-500">{r.studentIdNumber} • {r.hostelBlock} Rm {r.roomNumber}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{r.purpose}</p>
                      <p className="text-xs text-slate-500">{r.pickupLocation} → {r.destination}</p>
                      {r.additionalInfo && <p className="text-[11px] text-slate-400 mt-0.5">{r.additionalInfo}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {r.requiredDate} {r.requiredTime}<br />
                      <strong>{r.passengerCount}</strong> passengers
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <StatusBadge status={r.status} />
                      {r.assignedVehicleRegNo && <p className="text-slate-600 mt-1">{r.assignedVehicleRegNo} ({r.driverName})</p>}
                      {r.rejectionReason && <p className="text-rose-600 mt-1">{r.rejectionReason}</p>}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {["PENDING_APPROVAL", "SUBMITTED"].includes(r.status) ? (
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => setApproveModal(r)} className="px-3 py-1.5 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-xs">
                            <UserCheck className="w-3.5 h-3.5" /> Approve & Forward
                          </button>
                          <button type="button" onClick={() => setRejectModal(r)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={Boolean(approveModal)} onClose={() => setApproveModal(null)} title={`Approve & Forward — ${approveModal?.requestCode}`} maxWidth="max-w-md">
        <form onSubmit={handleApprove} className="space-y-4">
          <p className="text-xs text-slate-600">
            Approving <strong>{approveModal?.purpose}</strong> for <strong>{approveModal?.studentName}</strong> ({approveModal?.passengerCount} passengers) and forwarding it to the Transport Administrator for vehicle assignment.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Warden Remarks (Optional)</label>
            <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Verified medical / official purpose..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApproveModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Approving..." : "Approve & Forward"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rejectModal)} onClose={() => setRejectModal(null)} title={`Reject Request — ${rejectModal?.requestCode}`} maxWidth="max-w-md">
        <form onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason *</label>
            <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejecting this vehicle request..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
              {busy ? "Rejecting..." : "Reject Request"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function WardenServiceRequests() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [decisionModal, setDecisionModal] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/service-requests")
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const submitDecision = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/service-requests/${decisionModal.item.id}/${decisionModal.action}`, { remarks });
      setSuccess(`Service request ${decisionModal.item.requestCode} ${decisionModal.action}d.`);
      setDecisionModal(null);
      setRemarks("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Student Hostel Requests" subtitle="Approve or reject student gate passes, room changes, mess rebates, and bonafide requests." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <MaterialTableCard title="Service Requests Queue" subtitle={`${items.length} requests`}>
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState icon={FileText} title="No student service requests" description="Submitted service requests will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Request</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((sr) => (
                  <tr key={sr.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{sr.requestCode}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <strong className="text-slate-900 block">{sr.studentName}</strong>
                      {sr.hostelBlock} Rm {sr.roomNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[11px] font-semibold text-blue-600">{sr.requestType.replaceAll("_", " ")}</span>
                      <p className="font-semibold text-slate-900">{sr.title}</p>
                      <p className="text-xs text-slate-500">{sr.description}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{sr.requestedDate || formatDateTime(sr.createdAt)}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={sr.status} /></td>
                    <td className="py-3.5 px-5 text-right">
                      {sr.status === "PENDING" ? (
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => setDecisionModal({ item: sr, action: "approve" })} className="px-3 py-1.5 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">Approve</button>
                          <button type="button" onClick={() => setDecisionModal({ item: sr, action: "reject" })} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold">Reject</button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{sr.reviewedByName || "Reviewed"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={Boolean(decisionModal)} onClose={() => setDecisionModal(null)} title={`${decisionModal?.action === "approve" ? "Approve" : "Reject"} Request`} maxWidth="max-w-md">
        <form onSubmit={submitDecision} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Warden Remarks</label>
            <textarea required={decisionModal?.action === "reject"} rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add remarks for the student..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDecisionModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className={`px-4 py-2 rounded-xl text-white text-xs font-semibold ${decisionModal?.action === "reject" ? "bg-rose-600" : "bg-blue-600"}`}>
              {busy ? "Saving..." : "Confirm"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function WardenAnnouncements() {
  const [items, setItems] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "GENERAL",
    targetBlock: "ALL",
    pinned: false,
  });

  const load = () => {
    setLoading(true);
    Promise.all([apiClient.get("/announcements"), apiClient.get("/hostels")])
      .then(([a, h]) => {
        setItems(a.data || []);
        setHostels(h.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const createAnnouncement = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await apiClient.post("/announcements", form);
      setSuccess("Announcement published and students notified.");
      setForm({ title: "", content: "", category: "GENERAL", targetBlock: "ALL", pinned: false });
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
      await apiClient.delete(`/announcements/${deleteTarget.id}`);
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
      <PageHeader title="Manage Hostel Announcements" subtitle="Publish official notices and alerts for Takshila, Tejaswini & Nalanda hostels." />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={createAnnouncement} className="md-card p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" /> Publish Announcement
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Water tank cleaning schedule" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="GENERAL">General</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="URGENT">Urgent</option>
                <option value="EVENT">Event</option>
                <option value="MESS">Mess</option>
                <option value="TRANSPORT">Transport</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Hostel</label>
              <select value={form.targetBlock} onChange={(e) => setForm({ ...form, targetBlock: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="ALL">All Hostels</option>
                {hostels.map((h) => (
                  <option key={h.id} value={h.name}>{h.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message Content *</label>
            <textarea required rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write announcement details..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} className="rounded text-blue-600" />
            Pin announcement to top
          </label>
          <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/25">
            {busy ? "Publishing..." : "Publish Announcement"}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <LoadingSpinner />
          ) : items.length === 0 ? (
            <div className="md-card">
              <EmptyState icon={Megaphone} title="No announcements" description="Published notices will appear here." />
            </div>
          ) : (
            items.map((a) => (
              <div key={a.id} className="md-card p-5 flex justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {a.pinned && <Pin className="w-3.5 h-3.5 text-blue-600" />}
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold">{a.category}</span>
                    <span className="text-xs text-slate-400">{a.targetBlock} • {formatDateTime(a.createdAt)}</span>
                  </div>
                  <h3 className="font-bold text-slate-900">{a.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{a.content}</p>
                </div>
                <button type="button" onClick={() => setDeleteTarget(a)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 h-fit">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Announcement"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
