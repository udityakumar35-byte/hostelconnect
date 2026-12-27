import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Edit,
  Eye,
  Megaphone,
  MessageCircle,
  Phone,
  PhoneOff,
  Play,
  PlusCircle,
  Search,
  UserCheck,
  UserCircle,
  Users,
  Wrench,
} from "lucide-react";
import apiClient, { resolveMediaUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";
import ComplaintDetailModal from "../components/ComplaintDetailModal";
import {
  Alert,
  CampusGreetingHero,
  CircularRingCard,
  DigitalIdModal,
  EmptyState,
  LoadingSpinner,
  MaterialTableCard,
  Modal,
  PageHeader,
  PriorityBadge,
  QuickActionGrid,
  RingSection,
  StatCard,
  StatusBadge,
} from "../components/UiComponents";

function formatPhoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function formatWhatsAppPhone(phone) {
  const digits = formatPhoneDigits(phone);
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

function buildAbsoluteMediaUrl(url) {
  const resolved = resolveMediaUrl(url);
  if (!resolved) return "";
  if (resolved.startsWith("http://") || resolved.startsWith("https://")) return resolved;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${resolved.startsWith("/") ? "" : "/"}${resolved}`;
  }
  return resolved;
}

function buildWorkWhatsAppUrl(phone, task, workerName, extraRemarks) {
  const waPhone = formatWhatsAppPhone(phone);
  if (!waPhone) return "";
  const photoLink = task?.imageUrl ? buildAbsoluteMediaUrl(task.imageUrl) : "";
  const videoLink = task?.videoUrl ? buildAbsoluteMediaUrl(task.videoUrl) : "";
  const lines = [
    "*HostelConnect Work Assignment (SISTec-R)*",
    `Complaint ID: ${task?.complaintCode || "—"}`,
    `Title: ${task?.title || "—"}`,
    `Category: ${task?.categoryName || "General"} | Priority: ${task?.priority || "MEDIUM"}`,
    `Hostel: ${task?.hostelBlock || "—"} | Room: ${task?.roomNumber || "N/A"}`,
    `Student: ${task?.studentName || "—"}${task?.studentPhone ? ` (${task.studentPhone})` : ""}`,
    `Description: ${task?.description || "—"}`,
    `Assigned Worker: ${workerName || task?.assignedStaffName || "—"}`,
  ];
  const note = extraRemarks || task?.wardenRemarks;
  if (note) {
    lines.push(`Instructions: ${note}`);
  }
  if (photoLink) {
    lines.push(`Complaint Photo: ${photoLink}`);
  }
  if (videoLink) {
    lines.push(`Complaint Video: ${videoLink}`);
  }
  lines.push("Please call or message Staff Manager once work is completed.");
  return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(lines.join("\n"))}`;
}

async function copyComplaintPhotoToClipboard(imageUrl) {
  if (!imageUrl || typeof navigator === "undefined" || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    return false;
  }
  try {
    const absUrl = buildAbsoluteMediaUrl(imageUrl);
    const res = await fetch(absUrl);
    if (!res.ok) return false;
    const rawBlob = await res.blob();
    const imgUrl = URL.createObjectURL(rawBlob);
    const pngBlob = await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((b) => {
          URL.revokeObjectURL(imgUrl);
          resolve(b);
        }, "image/png");
      };
      img.onerror = () => {
        URL.revokeObjectURL(imgUrl);
        resolve(null);
      };
      img.src = imgUrl;
    });
    if (!pngBlob) return false;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

function buildMultiTaskWhatsAppUrl(phone, taskList, workerName) {
  if (!taskList || taskList.length === 0) return "";
  if (taskList.length === 1) {
    return buildWorkWhatsAppUrl(phone, taskList[0], workerName);
  }
  const waPhone = formatWhatsAppPhone(phone);
  if (!waPhone) return "";
  const lines = [
    `*HostelConnect Assigned Complaints (${taskList.length} Tasks) — SISTec-R*`,
    `Worker: ${workerName || "—"}`,
    "",
  ];
  taskList.forEach((task, idx) => {
    const photoLink = task?.imageUrl ? buildAbsoluteMediaUrl(task.imageUrl) : "";
    lines.push(
      `--- Task #${idx + 1} ---`,
      `Complaint ID: ${task?.complaintCode || "—"}`,
      `Title: ${task?.title || "—"} (${task?.categoryName || "General"} | ${task?.priority || "MEDIUM"})`,
      `Location: ${task?.hostelBlock || "—"} | Room ${task?.roomNumber || "N/A"}`,
      `Student: ${task?.studentName || "—"}${task?.studentPhone ? ` (${task.studentPhone})` : ""}`,
      `Description: ${task?.description || "—"}`
    );
    if (task?.wardenRemarks) lines.push(`Instructions: ${task.wardenRemarks}`);
    if (photoLink) lines.push(`Complaint Photo: ${photoLink}`);
    lines.push("");
  });
  lines.push("Please update Staff Manager once completed.");
  return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(lines.join("\n"))}`;
}

function WorkerWhatsAppModal({ open, onClose, worker, tasks, onAssigned }) {
  const [busyId, setBusyId] = useState(null);
  const [modalError, setModalError] = useState("");

  if (!open || !worker) return null;

  const openComplaints = (tasks || []).filter(
    (t) => t.status !== "RESOLVED" && t.status !== "REJECTED"
  );

  const assignAndWhatsApp = async (complaint) => {
    setBusyId(complaint.id);
    setModalError("");
    try {
      const url = buildWorkWhatsAppUrl(worker.phone, complaint, worker.name);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      await apiClient.put(`/complaints/${complaint.id}/assign`, {
        staffId: Number(worker.id),
        remarks: `Dispatched to ${worker.name} via WhatsApp`,
      });
      const copied = complaint.imageUrl ? await copyComplaintPhotoToClipboard(complaint.imageUrl) : false;
      onAssigned?.(complaint, worker, copied);
      onClose();
    } catch (err) {
      setModalError(err.message || "Could not assign complaint.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Send Complaint Details on WhatsApp — ${worker.name}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-600">
          No active complaint is assigned to <strong>{worker.name}</strong> ({worker.phone}) yet. Select a complaint below to assign it and open WhatsApp with full complaint details and photo:
        </p>

        {modalError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{modalError}</div>
        )}

        {openComplaints.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
            No pending or active complaints right now.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {openComplaints.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-blue-600">{c.complaintCode}</span>
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                  <p className="text-xs text-slate-500">
                    {c.hostelBlock} • Room {c.roomNumber} • {c.categoryName}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === c.id}
                  onClick={() => assignAndWhatsApp(c)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {busyId === c.id ? "Sending..." : "Assign & WhatsApp"}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
          <a
            href={buildWorkerGreetingWhatsAppUrl(worker)}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-slate-500 hover:text-emerald-700 underline"
          >
            Or open general WhatsApp chat
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

function buildWorkerGreetingWhatsAppUrl(worker) {
  const waPhone = formatWhatsAppPhone(worker?.phone);
  if (!waPhone) return "";
  const msg = `Hello ${worker?.name || ""}, this is the HostelConnect Staff Manager (SISTec-R Ratibad). Please confirm your availability for hostel maintenance work (${worker?.specialty || "General"}).`;
  return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(msg)}`;
}

export function StaffManagerDashboard() {
  const { user, unreadCount } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [idOpen, setIdOpen] = useState(false);
  const [waPickerWorker, setWaPickerWorker] = useState(null);
  const [dashMsg, setDashMsg] = useState("");

  const loadDashboard = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    Promise.all([
      apiClient.get("/dashboard/summary"),
      apiClient.get("/complaints"),
      apiClient.get("/staff-manager/workers"),
    ])
      .then(([s, c, w]) => {
        setSummary(s.data);
        setTasks(c.data || []);
        setWorkers(w.data || []);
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

  const triggerWorkerWhatsApp = async (worker) => {
    const assigned = tasks.filter(
      (t) =>
        String(t.assignedStaffId) === String(worker.id) &&
        t.status !== "RESOLVED" &&
        t.status !== "REJECTED"
    );
    if (assigned.length === 0) {
      setWaPickerWorker(worker);
      return;
    }
    const url = buildMultiTaskWhatsAppUrl(worker.phone, assigned, worker.name);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    const firstWithPhoto = assigned.find((t) => t.imageUrl);
    const copied = firstWithPhoto ? await copyComplaintPhotoToClipboard(firstWithPhoto.imageUrl) : false;
    setDashMsg(
      `Opened WhatsApp for ${worker.name} with ${assigned.length} assigned complaint detail(s)${
        copied ? " and copied photo (press Ctrl+V in WhatsApp)" : ""
      }.`
    );
  };

  const totalC = summary?.totalComplaints ?? 0;
  const resolvedC = summary?.resolvedComplaints ?? 0;
  const activeC = (summary?.pendingComplaints ?? 0) + (summary?.assignedComplaints ?? 0) + (summary?.inProgressComplaints ?? 0);
  const totalStaff = summary?.totalStaff ?? workers.length;
  const noPhoneStaff = summary?.noPhoneStaff ?? workers.filter((w) => !w.phone).length;

  const resolvedPct = totalC > 0 ? Math.round((resolvedC / totalC) * 100) : 100;
  const activePct = totalC > 0 ? Math.round((activeC / totalC) * 100) : 0;
  const noPhonePct = totalStaff > 0 ? Math.round((noPhoneStaff / totalStaff) * 100) : 0;

  const activeQueue = tasks.filter((t) => t.status !== "RESOLVED" && t.status !== "REJECTED");

  return (
    <div>
      <CampusGreetingHero
        user={user}
        subtitle="Staff Manager • Assign via WhatsApp, Call Workers & Update Progress"
        bannerTag="Maintenance Dispatch Hub • Takshila • Tejaswini • Nalanda"
        onOpenIdCard={() => setIdOpen(true)}
        rightActions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/staff-manager/tasks")}
              className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
            >
              <ClipboardList className="w-4 h-4" /> Dispatch & Update
            </button>
            <button
              type="button"
              onClick={() => navigate("/staff-manager/workers")}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
            >
              <Users className="w-4 h-4 text-blue-600" /> Staff Roster
            </button>
          </div>
        }
      />

      <Alert type="success" message={dashMsg} onClose={() => setDashMsg("")} />

      <RingSection title="Team Dispatch & Completion" onRefresh={() => loadDashboard(true)} refreshing={refreshing}>
        <CircularRingCard
          label="Resolved Rate"
          valueText={loading ? "—" : `${resolvedPct}%`}
          percent={resolvedPct}
          subText={`${resolvedC} of ${totalC} complaints`}
          color="#16a34a"
        />
        <CircularRingCard
          label="Active Queue"
          valueText={loading ? "—" : `${activeC}`}
          percent={activePct}
          subText="Pending, assigned & active"
          color="#2563eb"
        />
        <CircularRingCard
          label="No-Phone Staff"
          valueText={loading ? "—" : `${noPhoneStaff}`}
          percent={noPhonePct}
          subText={`Of ${totalStaff} maintenance workers`}
          color="#f59e0b"
        />
      </RingSection>

      <QuickActionGrid
        title="Staff Manager Workspace"
        items={[
          { label: "Assign & Dispatch", icon: ClipboardList, onClick: () => navigate("/staff-manager/tasks"), badge: activeC, tone: "blue" },
          { label: "Staff Roster & Phone", icon: Users, onClick: () => navigate("/staff-manager/workers"), badge: noPhoneStaff, tone: "amber" },
          { label: "Announcements", icon: Megaphone, onClick: () => navigate("/announcements"), tone: "emerald" },
          { label: "Notifications", icon: Bell, onClick: () => navigate("/notifications"), badge: unreadCount, tone: "indigo" },
          { label: "Manager ID Card", icon: CheckCircle2, onClick: () => setIdOpen(true), tone: "emerald" },
          { label: "My Profile", icon: UserCircle, onClick: () => navigate("/profile"), tone: "slate" },
        ]}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <MaterialTableCard
          title="Active Maintenance Queue"
          subtitle="Assign workers via WhatsApp, call directly, and update complaint status"
          className="lg:col-span-2"
          action={
            <button
              type="button"
              onClick={() => navigate("/staff-manager/tasks")}
              className="text-xs font-semibold text-white/90 hover:text-white"
            >
              Manage All →
            </button>
          }
        >
          <div className="p-5">
            {loading ? (
              <LoadingSpinner />
            ) : activeQueue.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="All caught up!" description="No pending or active maintenance tasks right now." />
            ) : (
              <div className="divide-y divide-slate-100">
                {activeQueue.slice(0, 6).map((t) => (
                  <div key={t.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600">{t.complaintCode}</span>
                        <PriorityBadge priority={t.priority} />
                        {t.assignedStaffName ? (
                          <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                            {t.assignedStaffName}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                            Unassigned
                          </span>
                        )}
                        {t.assignedStaffName && !t.assignedStaffPhone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                            <PhoneOff className="w-3 h-3" /> No Phone
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-1">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.hostelBlock} • Room {t.roomNumber} • {t.categoryName}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {t.assignedStaffPhone && (
                        <>
                          <a
                            href={`tel:${formatPhoneDigits(t.assignedStaffPhone)}`}
                            className="p-2 rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100"
                            title={`Call ${t.assignedStaffName}`}
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                          <a
                            href={buildWorkWhatsAppUrl(t.assignedStaffPhone, t, t.assignedStaffName)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              if (t.imageUrl) copyComplaintPhotoToClipboard(t.imageUrl);
                            }}
                            className="p-2 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                            title={`Send work details & photo on WhatsApp to ${t.assignedStaffName}`}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        </>
                      )}
                      <StatusBadge status={t.status} />
                      <button
                        type="button"
                        onClick={() => setSelectedId(t.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                        title="View Details"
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

        <MaterialTableCard
          title="Maintenance Workers"
          subtitle="Call or message workers directly"
          action={
            <button
              type="button"
              onClick={() => navigate("/staff-manager/workers")}
              className="text-xs font-semibold text-white/90 hover:text-white"
            >
              Roster →
            </button>
          }
        >
          <div className="p-5 space-y-3">
            {loading ? (
              <LoadingSpinner />
            ) : workers.length === 0 ? (
              <EmptyState icon={Users} title="No workers yet" description="Add maintenance staff from the Staff Roster page." />
            ) : (
              workers.slice(0, 6).map((w) => (
                <div key={w.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{w.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{w.specialty}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {w.hasPhone ? (
                      <>
                        <a
                          href={`tel:${formatPhoneDigits(w.phone)}`}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                          title={`Call ${w.name} (${w.phone})`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => triggerWorkerWhatsApp(w)}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          title={`Send complaint details on WhatsApp to ${w.name}`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate("/staff-manager/workers")}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded-full"
                      >
                        <PhoneOff className="w-2.5 h-2.5" /> Add Phone
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </MaterialTableCard>
      </div>

      <ComplaintDetailModal open={Boolean(selectedId)} complaintId={selectedId} onClose={() => setSelectedId(null)} />
      <DigitalIdModal open={idOpen} onClose={() => setIdOpen(false)} user={user} />
      <WorkerWhatsAppModal
        open={Boolean(waPickerWorker)}
        onClose={() => setWaPickerWorker(null)}
        worker={waPickerWorker}
        tasks={tasks}
        onAssigned={(c, w, copied) => {
          setDashMsg(
            `Assigned ${c.complaintCode} to ${w.name} and opened WhatsApp with complaint details${
              copied ? " (photo copied — press Ctrl+V in WhatsApp)" : ""
            }.`
          );
          loadDashboard(true);
        }}
      />
    </div>
  );
}

export function StaffManagerTasks() {
  const [tasks, setTasks] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [workerFilter, setWorkerFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [assignTarget, setAssignTarget] = useState(null);
  const [assignStaffId, setAssignStaffId] = useState("");
  const [assignPhoneOverride, setAssignPhoneOverride] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");

  const [updateTarget, setUpdateTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState("IN_PROGRESS");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/complaints", { params: { status: statusFilter } }),
      apiClient.get("/staff-manager/workers"),
    ])
      .then(([c, w]) => {
        setTasks(c.data || []);
        setWorkers(w.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  const selectedWorker = useMemo(
    () => workers.find((w) => String(w.id) === String(assignStaffId)) || null,
    [workers, assignStaffId]
  );

  useEffect(() => {
    if (selectedWorker) {
      setAssignPhoneOverride(selectedWorker.phone || "");
    } else {
      setAssignPhoneOverride("");
    }
  }, [selectedWorker]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (workerFilter === "UNASSIGNED" && t.assignedStaffId) return false;
      if (workerFilter === "NO_PHONE" && (!t.assignedStaffId || t.assignedStaffPhone)) return false;
      if (!["ALL", "UNASSIGNED", "NO_PHONE"].includes(workerFilter) && String(t.assignedStaffId) !== workerFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (t.complaintCode || "").toLowerCase().includes(q) ||
        (t.title || "").toLowerCase().includes(q) ||
        (t.hostelBlock || "").toLowerCase().includes(q) ||
        (t.roomNumber || "").toLowerCase().includes(q) ||
        (t.assignedStaffName || "").toLowerCase().includes(q) ||
        (t.studentName || "").toLowerCase().includes(q)
      );
    });
  }, [tasks, workerFilter, search]);

  const executeAssign = async (sendWhatsApp) => {
    if (!assignTarget || !assignStaffId) return;
    setBusy(true);
    setError("");
    try {
      const cleanedPhone = assignPhoneOverride.trim();
      if (selectedWorker && cleanedPhone && cleanedPhone !== (selectedWorker.phone || "")) {
        await apiClient.put(`/staff-manager/workers/${selectedWorker.id}`, { phone: cleanedPhone });
      }
      await apiClient.put(`/complaints/${assignTarget.id}/assign`, {
        staffId: Number(assignStaffId),
        remarks: assignRemarks,
      });

      const targetPhone = cleanedPhone || selectedWorker?.phone || "";
      let photoCopied = false;
      if (sendWhatsApp) {
        const waUrl = buildWorkWhatsAppUrl(targetPhone, assignTarget, selectedWorker?.name, assignRemarks);
        if (waUrl) {
          window.open(waUrl, "_blank", "noopener,noreferrer");
          if (assignTarget.imageUrl) {
            photoCopied = await copyComplaintPhotoToClipboard(assignTarget.imageUrl);
          }
        } else {
          setError("Worker assigned, but no phone number was entered for WhatsApp.");
        }
      }

      setSuccess(
        sendWhatsApp && targetPhone
          ? `Assigned ${assignTarget.complaintCode} to ${selectedWorker?.name} and opened WhatsApp${photoCopied ? " (photo copied — press Ctrl+V in WhatsApp to attach image)" : ""}.`
          : `Assigned ${assignTarget.complaintCode} to ${selectedWorker?.name || "worker"}.`
      );
      setAssignTarget(null);
      setAssignStaffId("");
      setAssignPhoneOverride("");
      setAssignRemarks("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiClient.put(`/complaints/${updateTarget.id}/status`, {
        status: nextStatus,
        resolutionNotes: notes,
        remarks: notes,
      });
      setSuccess(`Updated ${updateTarget.complaintCode} to ${nextStatus.replace("_", " ")}.`);
      setUpdateTarget(null);
      setNotes("");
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
        title="Staff Task Dispatch & WhatsApp Assignment"
        subtitle="Assign maintenance workers, send all complaint details on WhatsApp in one click, call workers, and update work status."
      />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="md-card p-4 mb-6 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaint, room, worker..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending Assignment</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={workerFilter}
          onChange={(e) => setWorkerFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="ALL">All Staff & Unassigned</option>
          <option value="NO_PHONE">No-Phone Staff Only</option>
          <option value="UNASSIGNED">Unassigned Only</option>
          {workers.map((w) => (
            <option key={w.id} value={String(w.id)}>
              {w.name} {w.hasPhone ? `(${w.phone})` : "(No Phone)"}
            </option>
          ))}
        </select>
      </div>

      <MaterialTableCard title="All Hostel Maintenance Tasks" subtitle={`${filtered.length} matching complaints`}>
        {loading ? (
          <LoadingSpinner />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Wrench} title="No matching complaints" description="Adjust filters or wait for new student complaints." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-4">Complaint</th>
                  <th className="py-3.5 px-4">Location / Student</th>
                  <th className="py-3.5 px-4">Assigned Staff</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Manager Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">{t.complaintCode}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500">{t.categoryName}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <strong className="text-slate-900 block">{t.hostelBlock} • Rm {t.roomNumber}</strong>
                      {t.studentName}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {t.assignedStaffName ? (
                        <div>
                          <span className="font-semibold text-slate-800 block">{t.assignedStaffName}</span>
                          {t.assignedStaffPhone ? (
                            <span className="text-[11px] text-emerald-700 font-semibold">{t.assignedStaffPhone}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              <PhoneOff className="w-2.5 h-2.5" /> No Phone
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-rose-600 font-semibold">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={t.status} /></td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedId(t.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </button>
                        {t.assignedStaffPhone && (
                          <>
                            <a
                              href={`tel:${formatPhoneDigits(t.assignedStaffPhone)}`}
                              className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 inline-flex items-center gap-1"
                              title={`Call ${t.assignedStaffName}`}
                            >
                              <Phone className="w-3.5 h-3.5" /> Call
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                const waUrl = buildWorkWhatsAppUrl(t.assignedStaffPhone, t, t.assignedStaffName);
                                if (waUrl) window.open(waUrl, "_blank", "noopener,noreferrer");
                                const copied = t.imageUrl ? await copyComplaintPhotoToClipboard(t.imageUrl) : false;
                                setSuccess(
                                  `Opened WhatsApp for ${t.assignedStaffName} with ${t.complaintCode} details${copied ? " and copied complaint photo (press Ctrl+V in WhatsApp to attach)." : "."}`
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-xs"
                              title="Send complaint details & photo on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </button>
                          </>
                        )}
                        {t.status !== "RESOLVED" && t.status !== "REJECTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setAssignTarget(t);
                                setAssignStaffId(t.assignedStaffId ? String(t.assignedStaffId) : "");
                                setAssignRemarks(t.wardenRemarks || "");
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                            >
                              {t.assignedStaffId ? "Reassign" : "Assign"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUpdateTarget(t);
                                setNextStatus(t.status === "ASSIGNED" || t.status === "PENDING" ? "IN_PROGRESS" : "RESOLVED");
                                setNotes(t.resolutionNotes || "");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-xs"
                            >
                              <Play className="w-3 h-3" /> Update Work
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

      {/* Dispatch Worker + 1-Click WhatsApp Modal */}
      <Modal open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title={`Dispatch Worker — ${assignTarget?.complaintCode}`} maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeAssign(false);
          }}
          className="space-y-4"
        >
          {assignTarget && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">{assignTarget.title}</p>
              <p className="text-slate-600">
                {assignTarget.hostelBlock} • Room {assignTarget.roomNumber} • Student: {assignTarget.studentName}
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Maintenance Worker *</label>
            <select
              required
              value={assignStaffId}
              onChange={(e) => setAssignStaffId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">Choose worker</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.specialty}) — {w.hasPhone ? w.phone : "No Phone"} • {w.activeTasks} active
                </option>
              ))}
            </select>
          </div>

          {selectedWorker && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Worker Phone / WhatsApp Number {selectedWorker.hasPhone ? "(editable)" : "(add number to enable WhatsApp & Call)"}
              </label>
              <div className="flex gap-2">
                <input
                  value={assignPhoneOverride}
                  onChange={(e) => setAssignPhoneOverride(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                {formatPhoneDigits(assignPhoneOverride) && (
                  <a
                    href={`tel:${formatPhoneDigits(assignPhoneOverride)}`}
                    className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </a>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispatch Notes / Instructions</label>
            <textarea
              rows={3}
              value={assignRemarks}
              onChange={(e) => setAssignRemarks(e.target.value)}
              placeholder="Location notes, parts needed, or special instructions..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={busy || !assignStaffId} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold disabled:opacity-50">
              {busy ? "Assigning..." : "Assign Worker"}
            </button>
            <button
              type="button"
              disabled={busy || !assignStaffId || !formatWhatsAppPhone(assignPhoneOverride)}
              onClick={() => executeAssign(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" />
              {busy ? "Dispatching..." : "Assign & Send WhatsApp"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(updateTarget)} onClose={() => setUpdateTarget(null)} title={`Log Work Update — ${updateTarget?.complaintCode}`} maxWidth="max-w-md">
        <form onSubmit={submitUpdate} className="space-y-4">
          {updateTarget?.assignedStaffName && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900">
              Logging progress on behalf of <strong>{updateTarget.assignedStaffName}</strong>
              {updateTarget.assignedStaffPhone ? ` (${updateTarget.assignedStaffPhone})` : " (No Phone — Managed by Staff Manager)"}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Work Status *</label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Work / Resolution Remarks *</label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Floor cleaned / Door hinge repaired by assigned worker..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUpdateTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Saving..." : "Save Update"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffManagerWorkers() {
  const [workers, setWorkers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [waPickerWorker, setWaPickerWorker] = useState(null);
  const [busy, setBusy] = useState(false);

  const [noPhone, setNoPhone] = useState(false);
  const [form, setForm] = useState({
    name: "",
    specialty: "",
    employeeId: "",
    shift: "DAY",
    phone: "",
    email: "",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/staff-manager/workers"),
      apiClient.get("/complaints").catch(() => ({ data: [] })),
    ])
      .then(([wRes, cRes]) => {
        setWorkers(wRes.data || []);
        setTasks(cRes.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleWorkerWhatsApp = async (worker) => {
    const assigned = tasks.filter(
      (t) =>
        String(t.assignedStaffId) === String(worker.id) &&
        t.status !== "RESOLVED" &&
        t.status !== "REJECTED"
    );
    if (assigned.length === 0) {
      setWaPickerWorker(worker);
      return;
    }
    const url = buildMultiTaskWhatsAppUrl(worker.phone, assigned, worker.name);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    const firstWithPhoto = assigned.find((t) => t.imageUrl);
    const copied = firstWithPhoto ? await copyComplaintPhotoToClipboard(firstWithPhoto.imageUrl) : false;
    setSuccess(
      `Opened WhatsApp for ${worker.name} with ${assigned.length} complaint detail(s)${
        copied ? " and copied complaint photo (press Ctrl+V in WhatsApp)" : ""
      }.`
    );
  };

  const openAddModal = () => {
    setEditTarget(null);
    setNoPhone(false);
    setForm({ name: "", specialty: "", employeeId: "", shift: "DAY", phone: "", email: "" });
    setModalOpen(true);
  };

  const openEditModal = (worker) => {
    setEditTarget(worker);
    setNoPhone(!worker.hasPhone);
    setForm({
      name: worker.name || "",
      specialty: worker.specialty || "",
      employeeId: worker.employeeId || "",
      shift: worker.shift || "DAY",
      phone: worker.phone || "",
      email: worker.email || "",
    });
    setModalOpen(true);
  };

  const saveWorker = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (editTarget) {
        await apiClient.put(`/staff-manager/workers/${editTarget.id}`, {
          name: form.name,
          specialty: form.specialty,
          employeeId: form.employeeId,
          shift: form.shift,
          phone: noPhone ? "" : form.phone,
        });
        setSuccess(`Updated phone & worker details for ${form.name}.`);
      } else {
        await apiClient.post("/staff-manager/workers", {
          name: form.name,
          specialty: form.specialty,
          employeeId: form.employeeId,
          shift: form.shift,
          phone: noPhone ? "" : form.phone,
          email: noPhone ? "" : form.email,
        });
        setSuccess(`Added ${form.name} to the maintenance staff roster.`);
      }
      setModalOpen(false);
      setEditTarget(null);
      setForm({ name: "", specialty: "", employeeId: "", shift: "DAY", phone: "", email: "" });
      setNoPhone(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleDuty = async (worker) => {
    setError("");
    try {
      await apiClient.put(`/staff-manager/workers/${worker.id}/availability`);
      setSuccess(`Updated duty status for ${worker.name}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const noPhoneCount = workers.filter((w) => !w.hasPhone).length;
  const availableCount = workers.filter((w) => w.available).length;

  return (
    <div>
      <PageHeader
        title="Maintenance Staff Roster"
        subtitle="Add workers with phone numbers, update numbers anytime, call workers, or message via WhatsApp."
        action={
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <PlusCircle className="w-4 h-4" /> Add Worker
          </button>
        }
      />
      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid sm:grid-cols-3 gap-5 mb-6">
        <StatCard label="Total Workers" value={workers.length} icon={Users} tone="blue" subtext="Registered maintenance staff" />
        <StatCard label="No-Phone Workers" value={noPhoneCount} icon={PhoneOff} tone="amber" subtext="Add phone anytime" />
        <StatCard label="On Duty Today" value={availableCount} icon={UserCheck} tone="emerald" subtext="Available for task dispatch" />
      </div>

      <MaterialTableCard title="Staff Directory" subtitle="Add phone numbers, call directly, or chat on WhatsApp">
        {loading ? (
          <LoadingSpinner />
        ) : workers.length === 0 ? (
          <EmptyState icon={Users} title="No workers found" description="Click Add Worker to register maintenance personnel and their phone numbers." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Worker</th>
                  <th className="py-3.5 px-4">Specialty</th>
                  <th className="py-3.5 px-4">Phone Number</th>
                  <th className="py-3.5 px-4">Active Tasks</th>
                  <th className="py-3.5 px-5 text-right">Actions & Duty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {workers.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{w.name}</p>
                      <p className="text-xs font-mono text-slate-500">{w.employeeId || `STF-${w.id}`}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 font-medium">{w.specialty}</td>
                    <td className="py-3.5 px-4 text-xs">
                      {w.hasPhone ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                          {w.phone}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                          <PhoneOff className="w-3 h-3" /> No Phone
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-slate-800">{w.activeTasks}</td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        {w.hasPhone && (
                          <>
                            <a
                              href={`tel:${formatPhoneDigits(w.phone)}`}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1"
                              title={`Call ${w.name}`}
                            >
                              <Phone className="w-3.5 h-3.5" /> Call
                            </a>
                            <button
                              type="button"
                              onClick={() => handleWorkerWhatsApp(w)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                              title={`Send complaint details on WhatsApp to ${w.name}`}
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(w)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" /> {w.hasPhone ? "Edit" : "Add Phone"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleDuty(w)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            w.available
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          {w.available ? "On Duty" : "Off Duty"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editTarget ? `Edit Worker / Phone — ${editTarget.name}` : "Add Maintenance Worker"} maxWidth="max-w-md">
        <form onSubmit={saveWorker} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Worker Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Raju Nishad"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Specialty / Trade *</label>
            <input
              required
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
              placeholder="Cleaning, Plumbing, Carpentry, Electricity..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Code</label>
            <input
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              placeholder="Auto if blank"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          {!noPhone && (
            <div className={editTarget ? "" : "grid grid-cols-2 gap-3"}>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp Number *</label>
                <input
                  required={!noPhone}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              {!editTarget && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Reference Email (optional)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Auto if blank"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          <label className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 cursor-pointer">
            <input
              type="checkbox"
              checked={noPhone}
              onChange={(e) => setNoPhone(e.target.checked)}
            />
            Worker does not have a phone / WhatsApp (managed directly by Staff Manager)
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold">
              {busy ? "Saving..." : editTarget ? "Save Changes" : "Add Worker"}
            </button>
          </div>
        </form>
      </Modal>

      <WorkerWhatsAppModal
        open={Boolean(waPickerWorker)}
        onClose={() => setWaPickerWorker(null)}
        worker={waPickerWorker}
        tasks={tasks}
        onAssigned={(c, w, copied) => {
          setSuccess(
            `Assigned ${c.complaintCode} to ${w.name} and opened WhatsApp with complaint details${
              copied ? " (photo copied — press Ctrl+V in WhatsApp)" : ""
            }.`
          );
          load();
        }}
      />
    </div>
  );
}
