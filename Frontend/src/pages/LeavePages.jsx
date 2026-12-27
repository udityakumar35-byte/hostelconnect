import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import jsQR from "jsqr";
import {
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileBadge2,
  ImagePlus,
  MapPin,
  Phone,
  PlusCircle,
  QrCode,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";
import LeavePassModal, { downloadLeavePassPdf } from "../components/LeavePassModal";
import {
  Alert,
  CalendarDatePicker,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  MaterialTableCard,
  Modal,
  PageHeader,
  StatusBadge,
  formatDateOnly,
  formatDateTime,
} from "../components/UiComponents";

const LEAVE_TYPES = ["Home Visit", "Holiday", "Personal Work", "Emergency", "Other"];

const formatDurationLabel = (start, end) => {
  if (!start || !end) return "—";
  const sMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(start));
  const eMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(end));
  if (!sMatch || !eMatch) return "—";
  const sUtc = Date.UTC(Number(sMatch[1]), Number(sMatch[2]) - 1, Number(sMatch[3]));
  const eUtc = Date.UTC(Number(eMatch[1]), Number(eMatch[2]) - 1, Number(eMatch[3]));
  const days = Math.round((eUtc - sUtc) / 86400000) + 1;
  if (Number.isNaN(days) || days <= 0) return "—";
  return `${days} day${days === 1 ? "" : "s"}`;
};

/* ============================================================================
   1. STUDENT HOSTEL LEAVE APPLICATION & TRACKING PAGE
   ============================================================================ */
export function StudentLeavePage() {
  const [prefill, setPrefill] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [alert, setAlert] = useState({ type: "", message: "" });
  const [passLeave, setPassLeave] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [detailLeave, setDetailLeave] = useState(null);

  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const [form, setForm] = useState({
    branch: "",
    leaveType: "Home Visit",
    reason: "",
    departureDate: "",
    expectedReturnDate: "",
    destinationAddress: "",
    city: "",
    contactDuringLeave: "",
    parentName: "",
    parentMobile: "",
    parentInformedDeclaration: false,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/leave-applications/student-prefill"),
      apiClient.get("/leave-applications"),
    ])
      .then(([pRes, lRes]) => {
        const p = pRes.data || {};
        setPrefill(p);
        setLeaves(lRes.data || []);
        setForm((prev) => ({
          ...prev,
          branch: prev.branch || p.branch || "",
          contactDuringLeave: prev.contactDuringLeave || p.mobileNumber || "",
          parentMobile: prev.parentMobile || p.parentMobile || "",
        }));
      })
      .catch(() => setAlert({ type: "error", message: "Failed to load hostel leave data." }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: "", message: "" });

    if (!form.parentInformedDeclaration) {
      setAlert({
        type: "error",
        message: "Please check the declaration confirming you have informed your parent/guardian.",
      });
      return;
    }
    if (!form.departureDate || !form.expectedReturnDate) {
      setAlert({ type: "error", message: "Please select both departure and expected return dates." });
      return;
    }
    if (form.expectedReturnDate < form.departureDate) {
      setAlert({ type: "error", message: "Expected return date cannot be before departure date." });
      return;
    }

    setSubmitting(true);
    try {
      const { departureDate, expectedReturnDate, ...restForm } = form;
      const { data } = await apiClient.post("/leave-applications", {
        ...restForm,
        departureDateTime: `${departureDate}T00:00:00`,
        expectedReturnDateTime: `${expectedReturnDate}T23:59:59`,
        branch: prefill?.branch || form.branch,
      });
      setAlert({
        type: "success",
        message: `Leave application ${data.leaveCode} submitted successfully for Warden approval.`,
      });
      setForm((prev) => ({
        ...prev,
        leaveType: "Home Visit",
        reason: "",
        departureDate: "",
        expectedReturnDate: "",
        destinationAddress: "",
        city: "",
        parentName: "",
        parentInformedDeclaration: false,
      }));
      loadData();
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.message || err?.response?.data?.error || "Could not submit leave application.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiClient.put(`/leave-applications/${cancelTarget.id}/cancel`);
      setAlert({ type: "success", message: `Application ${cancelTarget.leaveCode} cancelled.` });
      setCancelTarget(null);
      loadData();
    } catch (err) {
      setAlert({ type: "error", message: err?.response?.data?.message || "Could not cancel application." });
    } finally {
      setCancelling(false);
    }
  };

  const filteredLeaves = useMemo(() => {
    if (statusFilter === "ALL") return leaves;
    return leaves.filter((l) => String(l.status).toUpperCase() === statusFilter);
  }, [leaves, statusFilter]);

  const counts = useMemo(() => {
    const map = { ALL: leaves.length, PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0 };
    leaves.forEach((l) => {
      const k = String(l.status || "").toUpperCase();
      if (map[k] !== undefined) map[k] += 1;
    });
    return map;
  }, [leaves]);

  return (
    <div>
      <PageHeader
        title="Hostel Leave Application"
        subtitle="Apply for hostel leave, track Warden approval, and download your QR Digital Leave Pass"
        action={
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <PlusCircle className="w-4 h-4" /> {showForm ? "Hide Application Form" : "New Leave Application"}
          </button>
        }
      />

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: "", message: "" })} />

      {showForm && (
        <MaterialTableCard
          title="Hostel Leave Request Form"
          subtitle="Warden approval is mandatory. Parent/Guardian details are collected strictly for record purposes."
        >
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
            {/* Auto-filled Student Details */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" /> Student Details (Auto-Filled)
                </span>
                <span className="text-[11px] text-slate-500">Synced from your HostelConnect profile</span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Student Name</label>
                  <input
                    readOnly
                    value={prefill?.studentName || ""}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Enrollment Number</label>
                  <input
                    readOnly
                    value={prefill?.enrollmentNumber || "Not set"}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-mono font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Branch *</label>
                  <input
                    required
                    readOnly={Boolean(prefill?.branch)}
                    value={prefill?.branch || form.branch}
                    onChange={(e) => setForm({ ...form, branch: e.target.value })}
                    placeholder="e.g., B.Tech Computer Science"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Hostel Name</label>
                  <input
                    readOnly
                    value={prefill?.hostelName || "Not Assigned"}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Room Number</label>
                  <input
                    readOnly
                    value={prefill?.roomNumber || "N/A"}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Mobile Number</label>
                  <input
                    readOnly
                    value={prefill?.mobileNumber || "Not set"}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Leave Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-blue-600" /> Leave Schedule & Destination Details
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Leave Type *</label>
                  <select
                    required
                    value={form.leaveType}
                    onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {LEAVE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Departure Date *</label>
                  <CalendarDatePicker
                    required
                    min={todayIso}
                    value={form.departureDate}
                    placeholder="Select departure date"
                    onChange={(nextDate) =>
                      setForm((prev) => ({
                        ...prev,
                        departureDate: nextDate,
                        expectedReturnDate:
                          prev.expectedReturnDate && nextDate && prev.expectedReturnDate < nextDate
                            ? ""
                            : prev.expectedReturnDate,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Return Date *</label>
                  <CalendarDatePicker
                    required
                    min={form.departureDate || todayIso}
                    value={form.expectedReturnDate}
                    placeholder="Select return date"
                    onChange={(nextDate) => setForm((prev) => ({ ...prev, expectedReturnDate: nextDate }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g., Bhopal / Indore"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number During Leave *</label>
                  <input
                    required
                    value={form.contactDuringLeave}
                    onChange={(e) => setForm({ ...form, contactDuringLeave: e.target.value })}
                    placeholder="10-digit active mobile number"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Address *</label>
                  <input
                    required
                    value={form.destinationAddress}
                    onChange={(e) => setForm({ ...form, destinationAddress: e.target.value })}
                    placeholder="House No, Street / Area"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Leave *</label>
                <textarea
                  required
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Clearly state the reason for your hostel leave..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            {/* Parent / Guardian Information (Record Only) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-slate-600" /> Parent / Guardian Information
                </h3>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 self-start">
                  For Record Purposes Only — No Verification Sent
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                  <input
                    required
                    value={form.parentName}
                    onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                    placeholder="Full name of parent or guardian"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Mobile Number *</label>
                  <input
                    required
                    value={form.parentMobile}
                    onChange={(e) => setForm({ ...form, parentMobile: e.target.value })}
                    placeholder="10-digit parent/guardian mobile number"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Mandatory Student Declaration */}
            <label className="flex items-start gap-3 p-4 rounded-xl border border-blue-200 bg-blue-50 cursor-pointer">
              <input
                type="checkbox"
                checked={form.parentInformedDeclaration}
                onChange={(e) => setForm({ ...form, parentInformedDeclaration: e.target.checked })}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                <strong>Student Declaration *:</strong> I am applying for hostel leave on my own request. I have conveyed the same to my parents / guardians and we jointly take complete responsibility of my going out of hostel. In case if any untoward incidence occurs with me I will be solely responsible for the same, the Institute administration will not be held responsible for that.
              </span>
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-600 text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-blue-500/25 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Submitting Leave..." : "Submit Leave Application"}
              </button>
            </div>
          </form>
        </MaterialTableCard>
      )}

      {/* Application History & Status Tracking */}
      <MaterialTableCard
        title="My Leave Applications & Passes"
        subtitle="Track Warden decision, read remarks, cancel pending applications, or download approved PDF Leave Passes"
        headerRight={
          <div className="flex items-center gap-1.5 flex-wrap">
            {["ALL", "PENDING", "APPROVED", "REJECTED", "CANCELLED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  statusFilter === st ? "bg-white text-blue-700" : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {st} ({counts[st]})
              </button>
            ))}
          </div>
        }
      >
        <div className="p-5">
          {loading ? (
            <LoadingSpinner />
          ) : filteredLeaves.length === 0 ? (
            <EmptyState
              icon={FileBadge2}
              title="No leave applications found"
              description="Submit a hostel leave application above to track status and receive your Digital Leave Pass."
            />
          ) : (
            <div className="space-y-3">
              {filteredLeaves.map((l) => (
                <div key={l.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-blue-600">{l.leaveCode}</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {l.leaveType}
                      </span>
                      <StatusBadge status={l.status} />
                      {l.passCode && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px] font-bold">
                          Pass: {l.passCode}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Duration: {formatDurationLabel(l.departureDateTime, l.expectedReturnDateTime)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">{l.reason}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDateOnly(l.departureDateTime)} → {formatDateOnly(l.expectedReturnDateTime)}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {l.city}
                      </span>
                    </div>

                    {l.wardenRemarks && (
                      <div className="mt-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                        <span className="font-semibold">Warden Remarks ({l.reviewedByName || "Warden"}): </span>
                        {l.wardenRemarks}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailLeave(l)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Details
                    </button>

                    {l.status === "APPROVED" && l.passCode && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPassLeave(l)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm"
                        >
                          <QrCode className="w-3.5 h-3.5" /> View QR Pass
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadLeavePassPdf(l)}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-semibold flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </button>
                      </>
                    )}

                    {l.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(l)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </MaterialTableCard>

      <LeavePassModal open={Boolean(passLeave)} onClose={() => setPassLeave(null)} leave={passLeave} />

      <Modal open={Boolean(detailLeave)} onClose={() => setDetailLeave(null)} title={`Leave Details — ${detailLeave?.leaveCode || ""}`}>
        {detailLeave && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <StatusBadge status={detailLeave.status} />
              <span className="font-semibold text-slate-700">{detailLeave.leaveType}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div><span className="text-slate-400 block">Student</span><span className="font-semibold text-slate-900">{detailLeave.studentName} ({detailLeave.enrollmentNumber})</span></div>
              <div><span className="text-slate-400 block">Branch / Hostel</span><span className="font-semibold text-slate-900">{detailLeave.branch} • {detailLeave.hostelName} Rm {detailLeave.roomNumber}</span></div>
              <div><span className="text-slate-400 block">Departure Date</span><span className="font-semibold text-slate-900">{formatDateOnly(detailLeave.departureDateTime)}</span></div>
              <div><span className="text-slate-400 block">Expected Return Date</span><span className="font-semibold text-slate-900">{formatDateOnly(detailLeave.expectedReturnDateTime)}</span></div>
              <div><span className="text-slate-400 block">Destination</span><span className="font-semibold text-slate-900">{detailLeave.destinationAddress}, {detailLeave.city}</span></div>
              <div><span className="text-slate-400 block">Contact During Leave</span><span className="font-semibold text-slate-900">{detailLeave.contactDuringLeave}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-400 block">Parent/Guardian (Record Only)</span><span className="font-semibold text-slate-900">{detailLeave.parentName} • {detailLeave.parentMobile}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-400 block">Reason</span><span className="font-medium text-slate-800">{detailLeave.reason}</span></div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Leave Application"
        message={`Are you sure you want to cancel pending leave application ${cancelTarget?.leaveCode}?`}
        confirmLabel="Yes, Cancel Leave"
        tone="danger"
        busy={cancelling}
        onConfirm={handleCancelLeave}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

/* ============================================================================
   2. WARDEN LEAVE APPROVALS DASHBOARD PAGE (WARDEN-ONLY AUTHORITY)
   ============================================================================ */
export function WardenLeavePage() {
  const { user } = useAuth();
  const isWarden = String(user?.role || "").toUpperCase() === "WARDEN";
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: "", message: "" });
  const [selected, setSelected] = useState(null);
  const [passLeave, setPassLeave] = useState(null);

  const [decisionModal, setDecisionModal] = useState({ open: false, mode: "APPROVE", leave: null });
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const loadLeaves = () => {
    setLoading(true);
    apiClient
      .get("/leave-applications")
      .then((res) => setLeaves(res.data || []))
      .catch(() => setAlert({ type: "error", message: "Could not load student leave applications." }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leaves.filter((l) => {
      const matchStatus = statusFilter === "ALL" || String(l.status).toUpperCase() === statusFilter;
      const matchQuery =
        !q ||
        (l.studentName || "").toLowerCase().includes(q) ||
        (l.enrollmentNumber || "").toLowerCase().includes(q) ||
        (l.leaveCode || "").toLowerCase().includes(q) ||
        (l.city || "").toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [leaves, statusFilter, search]);

  const counts = useMemo(() => {
    const c = { ALL: leaves.length, PENDING: 0, APPROVED: 0, REJECTED: 0 };
    leaves.forEach((l) => {
      const s = String(l.status || "").toUpperCase();
      if (c[s] !== undefined) c[s] += 1;
    });
    return c;
  }, [leaves]);

  const openDecision = (leave, mode) => {
    setDecisionModal({ open: true, mode, leave });
    setRemarks(mode === "APPROVE" ? "Approved by Warden. Safe journey." : "");
  };

  const submitDecision = async (e) => {
    e.preventDefault();
    const { mode, leave } = decisionModal;
    if (!leave) return;
    if (mode === "REJECT" && !remarks.trim()) {
      setAlert({ type: "error", message: "Please provide remarks before rejecting a leave application." });
      return;
    }
    setSaving(true);
    try {
      const endpoint =
        mode === "APPROVE"
          ? `/leave-applications/${leave.id}/approve`
          : `/leave-applications/${leave.id}/reject`;
      const { data } = await apiClient.put(endpoint, { remarks: remarks.trim() });
      setAlert({
        type: "success",
        message:
          mode === "APPROVE"
            ? `Leave ${data.leaveCode} approved. Digital Leave Pass ${data.passCode} generated.`
            : `Leave ${data.leaveCode} rejected and student notified.`,
      });
      setDecisionModal({ open: false, mode: "APPROVE", leave: null });
      setSelected(null);
      loadLeaves();
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.message || err?.response?.data?.error || "Action failed.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Hostel Leave Approvals"
        subtitle="Review student leave applications, verify leave details, and approve or reject passes (Warden Authority Only)"
      />

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: "", message: "" })} />

      {!isWarden && (
        <Alert type="error" message="Read-only notice: Only authorized Hostel Wardens may approve or reject leave applications." />
      )}

      {/* Search & Filter Controls */}
      <div className="md-card p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {["ALL", "PENDING", "APPROVED", "REJECTED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                statusFilter === st
                  ? "bg-gradient-to-tr from-blue-700 to-blue-500 text-white border-transparent shadow-sm"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or enrollment no..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </div>

      <MaterialTableCard
        title="Leave Applications Queue"
        subtitle={`${filtered.length} matching application${filtered.length === 1 ? "" : "s"}`}
      >
        <div className="p-5">
          {loading ? (
            <LoadingSpinner />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No leave applications found"
              description="Student leave applications will appear here once submitted."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Code</th>
                    <th className="py-3 pr-3">Student & Enrollment</th>
                    <th className="py-3 pr-3">Hostel / Branch</th>
                    <th className="py-3 pr-3">Leave & Destination</th>
                    <th className="py-3 pr-3">Schedule</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3 align-top">
                        <span className="font-mono font-bold text-blue-600 block">{l.leaveCode}</span>
                        {l.passCode && <span className="font-mono text-[11px] text-emerald-700 font-semibold">{l.passCode}</span>}
                      </td>
                      <td className="py-3.5 pr-3 align-top">
                        <p className="font-bold text-slate-900">{l.studentName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{l.enrollmentNumber}</p>
                        <p className="text-[11px] text-slate-500">{l.mobileNumber}</p>
                      </td>
                      <td className="py-3.5 pr-3 align-top">
                        <p className="font-semibold text-slate-800">{l.hostelName} • Rm {l.roomNumber}</p>
                        <p className="text-[11px] text-slate-500">{l.branch}</p>
                      </td>
                      <td className="py-3.5 pr-3 align-top max-w-xs">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                          {l.leaveType}
                        </span>
                        <p className="text-slate-800 font-medium mt-1 line-clamp-2">{l.reason}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{l.destinationAddress}, {l.city}</p>
                      </td>
                      <td className="py-3.5 pr-3 align-top whitespace-nowrap">
                        <p className="text-slate-800 font-medium">Out: {formatDateOnly(l.departureDateTime)}</p>
                        <p className="text-slate-500">In: {formatDateOnly(l.expectedReturnDateTime)}</p>
                      </td>
                      <td className="py-3.5 pr-3 align-top">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="py-3.5 text-right align-top">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setSelected(l)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
                          >
                            View
                          </button>
                          {isWarden && l.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openDecision(l, "APPROVE")}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => openDecision(l, "REJECT")}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {l.status === "APPROVED" && l.passCode && (
                            <button
                              type="button"
                              onClick={() => setPassLeave(l)}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-semibold flex items-center gap-1"
                            >
                              <QrCode className="w-3.5 h-3.5" /> Pass
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </MaterialTableCard>

      {/* Full Application Inspection Modal */}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Leave Application — ${selected?.leaveCode || ""}`}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.status} />
                <span className="font-bold text-slate-900">{selected.leaveType}</span>
              </div>
              <span className="text-slate-400">Submitted {formatDateTime(selected.createdAt)}</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div><span className="text-slate-400 block">Student Name</span><span className="font-bold text-slate-900">{selected.studentName}</span></div>
              <div><span className="text-slate-400 block">Enrollment Number</span><span className="font-mono font-bold text-slate-900">{selected.enrollmentNumber}</span></div>
              <div><span className="text-slate-400 block">Branch</span><span className="font-semibold text-slate-800">{selected.branch}</span></div>
              <div><span className="text-slate-400 block">Hostel & Room</span><span className="font-semibold text-slate-800">{selected.hostelName} • Room {selected.roomNumber}</span></div>
              <div><span className="text-slate-400 block">Student Mobile</span><span className="font-semibold text-slate-800">{selected.mobileNumber}</span></div>
              <div><span className="text-slate-400 block">Contact During Leave</span><span className="font-semibold text-slate-800">{selected.contactDuringLeave}</span></div>
              <div><span className="text-slate-400 block">Departure Date</span><span className="font-semibold text-emerald-700">{formatDateOnly(selected.departureDateTime)}</span></div>
              <div><span className="text-slate-400 block">Expected Return Date</span><span className="font-semibold text-amber-700">{formatDateOnly(selected.expectedReturnDateTime)}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-400 block">Destination Address & City</span><span className="font-semibold text-slate-800">{selected.destinationAddress}, {selected.city}</span></div>
              <div className="sm:col-span-2"><span className="text-slate-400 block">Reason for Leave</span><span className="text-slate-800">{selected.reason}</span></div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-slate-800">Parent / Guardian Record (Informational Only)</p>
              <p className="text-slate-700">Name: <strong>{selected.parentName}</strong> • Mobile: <strong>{selected.parentMobile}</strong></p>
              <p className="text-emerald-700 font-semibold">
                {selected.parentInformedDeclaration ? "✓ Student confirmed parent/guardian has been informed." : "Declaration missing"}
              </p>
            </div>

            {selected.wardenRemarks && (
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <span className="font-bold text-slate-800">Warden Remarks:</span> {selected.wardenRemarks}
              </div>
            )}

            {isWarden && selected.status === "PENDING" && (
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => openDecision(selected, "REJECT")}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" /> Reject Leave
                </button>
                <button
                  type="button"
                  onClick={() => openDecision(selected, "APPROVE")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve & Generate QR Pass
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve / Reject Remarks Modal */}
      <Modal
        open={decisionModal.open}
        onClose={() => setDecisionModal({ open: false, mode: "APPROVE", leave: null })}
        title={
          decisionModal.mode === "APPROVE"
            ? `Approve Leave — ${decisionModal.leave?.leaveCode || ""}`
            : `Reject Leave — ${decisionModal.leave?.leaveCode || ""}`
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={submitDecision} className="space-y-4">
          <p className="text-xs text-slate-600">
            Student: <strong>{decisionModal.leave?.studentName}</strong> ({decisionModal.leave?.enrollmentNumber})
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warden Remarks {decisionModal.mode === "REJECT" ? "*" : "(Optional)"}
            </label>
            <textarea
              required={decisionModal.mode === "REJECT"}
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                decisionModal.mode === "APPROVE"
                  ? "Optional remarks for student & gate security..."
                  : "State the reason for rejecting this leave application..."
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionModal({ open: false, mode: "APPROVE", leave: null })}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-50 ${
                decisionModal.mode === "APPROVE" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {saving ? "Saving..." : decisionModal.mode === "APPROVE" ? "Approve & Generate Pass" : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>

      <LeavePassModal open={Boolean(passLeave)} onClose={() => setPassLeave(null)} leave={passLeave} />
    </div>
  );
}

/* ============================================================================
   3. SECURITY STAFF QR CODE / PASS VERIFICATION PAGE
   ============================================================================ */
export function VerifyLeavePassPage() {
  const [searchParams] = useSearchParams();
  const [codeInput, setCodeInput] = useState(searchParams.get("token") || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerHint, setScannerHint] = useState("");
  const [gateBusy, setGateBusy] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  const runVerify = async (value) => {
    const query = (value ?? codeInput).trim();
    if (!query) return;
    setLoading(true);
    setAlert({ type: "", message: "" });
    try {
      const { data } = await apiClient.get("/leave-applications/verify-pass", {
        params: { code: query },
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setAlert({
        type: "error",
        message: err?.response?.data?.message || err.message || "Verification request failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      setCodeInput(token);
      runVerify(token);
    }
    return () => {
      stopCamera();
    };
  }, [searchParams]);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  const decodeVideoFrame = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
    const canvas = canvasRef.current || document.createElement("canvas");
    canvasRef.current = canvas;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: "attemptBoth" });
    return qr?.data || null;
  };

  const startCameraScan = async () => {
    setScannerHint("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setScannerHint("Camera access requires HTTPS or localhost in a modern browser. You can still upload a QR image or enter the Pass Code.");
      return;
    }
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        // Desktop/laptop fallback when rear camera constraint isn't available
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setScannerOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      scanTimerRef.current = setInterval(() => {
        try {
          const scanned = decodeVideoFrame();
          if (scanned) {
            stopCamera();
            setCodeInput(scanned);
            runVerify(scanned);
          }
        } catch {
          // ignore transient frame error
        }
      }, 250);
    } catch {
      setScannerHint("Unable to open camera. Please allow camera permission in browser settings, or use 'Scan QR Image' / manual Pass Code.");
    }
  };

  const handleScanImageFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setScannerHint("");
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = canvasRef.current || document.createElement("canvas");
        canvasRef.current = canvas;
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: "attemptBoth" });
        if (qr?.data) {
          setCodeInput(qr.data);
          runVerify(qr.data);
        } else {
          setScannerHint("No QR code could be detected in that image. Try a clearer photo or enter the Pass Code manually.");
        }
      } catch {
        setScannerHint("Could not read that image file. Please try another QR photo or enter the Pass Code.");
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      setScannerHint("Invalid image file selected.");
    };
    img.src = objUrl;
  };

  const handleGateAction = async (action) => {
    if (!result?.leave?.id) return;
    setGateBusy(true);
    try {
      const { data } = await apiClient.post(`/leave-applications/${result.leave.id}/gate-event`, { action });
      setResult((prev) => (prev ? { ...prev, leave: data } : prev));
      setAlert({
        type: "success",
        message: action === "CHECK_OUT" ? "Gate exit timestamp recorded." : "Student hostel return recorded.",
      });
    } catch (err) {
      setAlert({ type: "error", message: err?.response?.data?.message || "Failed to record gate event." });
    } finally {
      setGateBusy(false);
    }
  };

  const leave = result?.leave;

  return (
    <div>
      <PageHeader
        title="Verify Digital Leave Pass (QR)"
        subtitle="Security Staff & Hostel Gate Verification — scan QR code or enter Pass Code / Leave Code"
      />

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: "", message: "" })} />

      <MaterialTableCard
        title="Security Gate Pass Verification"
        subtitle="Only Warden-approved passes with valid dates are cleared for hostel exit"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerify();
            }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="relative flex-1 min-w-[240px]">
              <QrCode className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Scan QR code or type Pass Code (e.g., LP-2026-0001) or Token (HC-LP-...)"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-11 px-4 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 disabled:opacity-50 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" /> {loading ? "Verifying..." : "Verify Pass"}
            </button>
            <button
              type="button"
              onClick={scannerOpen ? stopCamera : startCameraScan}
              className="h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
            >
              <Camera className="w-4 h-4 text-blue-600" /> {scannerOpen ? "Stop Camera" : "Camera Scan"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleScanImageFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
            >
              <ImagePlus className="w-4 h-4 text-emerald-600" /> Upload QR
            </button>
          </form>

          {scannerHint && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              {scannerHint}
            </p>
          )}

          {scannerOpen && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 max-w-md mx-auto relative">
              <video ref={videoRef} className="w-full h-72 object-cover" muted playsInline />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-44 h-44 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
              </div>
              <div className="relative z-10 flex items-center justify-between px-4 py-2.5 bg-slate-950/90 text-[11px] text-slate-200">
                <span>Hold Digital Leave Pass QR inside the green box</span>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {result && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                result.valid
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-rose-50 border-rose-200"
              }`}
            >
              <div className="flex items-start gap-3">
                {result.valid ? (
                  <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-7 h-7 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className={`text-base font-extrabold ${result.valid ? "text-emerald-900" : "text-rose-900"}`}>
                      {result.valid ? "VALID DIGITAL LEAVE PASS" : "PASS NOT VALID"}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80 text-slate-800 border border-slate-200">
                      {result.verificationState}
                    </span>
                  </div>
                  <p className={`text-sm mt-1 ${result.valid ? "text-emerald-800" : "text-rose-800"}`}>
                    {result.message}
                  </p>
                </div>
              </div>

              {leave && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-600">{leave.passCode || leave.leaveCode}</span>
                      <StatusBadge status={leave.status} />
                    </div>
                    <span className="text-slate-500">Approved by {leave.reviewedByName || "Warden"}</span>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    <div><span className="text-slate-400 block">Student Name</span><span className="font-bold text-slate-900 text-sm">{leave.studentName}</span></div>
                    <div><span className="text-slate-400 block">Enrollment Number</span><span className="font-mono font-bold text-slate-900">{leave.enrollmentNumber}</span></div>
                    <div><span className="text-slate-400 block">Hostel & Room</span><span className="font-semibold text-slate-800">{leave.hostelName} • Rm {leave.roomNumber}</span></div>
                    <div><span className="text-slate-400 block">Branch</span><span className="font-semibold text-slate-800">{leave.branch}</span></div>
                    <div><span className="text-slate-400 block">Departure Date</span><span className="font-semibold text-emerald-700">{formatDateOnly(leave.departureDateTime)}</span></div>
                    <div><span className="text-slate-400 block">Expected Return Date</span><span className="font-semibold text-amber-700">{formatDateOnly(leave.expectedReturnDateTime)}</span></div>
                    <div className="sm:col-span-2"><span className="text-slate-400 block">Destination</span><span className="font-semibold text-slate-800">{leave.destinationAddress}, {leave.city}</span></div>
                    <div><span className="text-slate-400 block">Student Mobile</span><span className="font-semibold text-slate-800">{leave.mobileNumber}</span></div>
                  </div>

                  {leave.status === "APPROVED" && (
                    <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-[11px] text-slate-600 space-x-3">
                        <span>Checked Out: <strong>{formatDateTime(leave.checkedOutAt)}</strong></span>
                        <span>Returned: <strong>{formatDateTime(leave.returnedAt)}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        {!leave.checkedOutAt && result.valid && (
                          <button
                            type="button"
                            disabled={gateBusy}
                            onClick={() => handleGateAction("CHECK_OUT")}
                            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                          >
                            Record Gate Exit
                          </button>
                        )}
                        {!leave.returnedAt && (
                          <button
                            type="button"
                            disabled={gateBusy}
                            onClick={() => handleGateAction("CHECK_IN")}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                          >
                            Record Hostel Return
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </MaterialTableCard>
    </div>
  );
}
