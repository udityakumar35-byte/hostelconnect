import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  RefreshCw,
  Shield,
  X,
} from "lucide-react";

const STATUS_STYLES = {
  SUBMITTED: "bg-slate-100 text-slate-700 border-slate-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 border-amber-200",
  ASSIGNED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  APPROVED: "bg-sky-50 text-sky-700 border-sky-200",
  VEHICLE_ASSIGNED: "bg-blue-100 text-blue-800 border-blue-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  CANCELLED: "bg-slate-100 text-slate-500 border-slate-200",
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ON_TRIP: "bg-blue-50 text-blue-700 border-blue-200",
  MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",
};

const PRIORITY_STYLES = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-orange-50 text-orange-700",
  URGENT: "bg-rose-50 text-rose-700",
};

export function StatusBadge({ status }) {
  const key = String(status || "PENDING").toUpperCase();
  const cls = STATUS_STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border tracking-wide ${cls}`}>
      {key.replaceAll("_", " ")}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const key = String(priority || "MEDIUM").toUpperCase();
  const cls = PRIORITY_STYLES[key] || "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide ${cls}`}>
      {key}
    </span>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Time-aware Campus Greeting + Banner Hero (inspired by modern college portal dashboards)
 */
export function CampusGreetingHero({ user, subtitle, bannerTag = "Takshila • Tejaswini • Nalanda", onOpenIdCard, rightActions }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <div className="space-y-4 mb-6">
      {/* Top Greeting Strip */}
      <div className="md-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-blue-700 to-sky-500 text-white font-extrabold text-xl flex items-center justify-center shadow-md shadow-blue-500/25 ring-4 ring-blue-50 shrink-0">
            {(user?.name || "U").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{greeting}</p>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 uppercase tracking-tight truncate">
              {user?.name || "HostelConnect User"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {subtitle || `${user?.hostelBlock || "Central Campus"}${user?.roomNumber ? ` • Room ${user.roomNumber}` : ""}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {rightActions}
          {onOpenIdCard && (
            <button
              type="button"
              onClick={onOpenIdCard}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 flex items-center gap-2 transition-colors"
              title="View Digital Hostel ID"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-700 to-blue-500 text-white flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold text-blue-600 block leading-none">HOSTEL ID</span>
                <span className="text-xs font-bold text-slate-800">{user?.studentId || user?.employeeId || user?.role}</span>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Campus Banner Card */}
      <div className="rounded-2xl overflow-hidden relative h-44 sm:h-56 text-white shadow-md border border-slate-200/80">
        <img
          src="/sistec-campus-banner.jpg"
          alt="Welcome to SISTec-R Ratibad Campus"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
        <div className="relative z-10 h-full px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/60 backdrop-blur-sm text-[11px] font-semibold text-blue-100 border border-white/20">
              <Building2 className="w-3.5 h-3.5 text-sky-300" />
              {bannerTag}
            </span>
            <p className="text-sm sm:text-base font-bold mt-2 tracking-tight drop-shadow-sm">
              Smart Hostel Comfort, Maintenance & College Transport
            </p>
          </div>
          <div className="flex items-center gap-1.5 self-end sm:mb-1">
            <span className="w-2 h-2 rounded-full bg-white" />
            <span className="w-2 h-2 rounded-full bg-white/50" />
            <span className="w-2 h-2 rounded-full bg-white/50" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Circular Progress Ring Card (like Theory / Practical / Overall attendance rings)
 */
export function CircularRingCard({ label, valueText, percent = 0, subText, color = "#2563eb" }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="md-card p-5 flex flex-col items-center justify-center text-center transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-extrabold text-slate-900 tabular-nums">{valueText}</span>
        </div>
      </div>
      <p className="text-sm font-bold text-slate-800 mt-2">{label}</p>
      {subText && <p className="text-[11px] text-slate-400 mt-0.5">{subText}</p>}
    </div>
  );
}

export function RingSection({ title, onRefresh, refreshing, children }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{children}</div>
    </div>
  );
}

/**
 * 3-Column Circular Icon Quick Action Hub (like Academic section in campus app)
 */
export function QuickActionGrid({ title = "Hostel Hub", items = [] }) {
  return (
    <div className="md-card p-5 sm:p-6 mb-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <span className="text-[11px] font-medium text-slate-400">Quick Access</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-y-6 gap-x-3">
        {items.map(({ label, icon: Icon, onClick, badge, tone = "blue" }) => {
          const iconTones = {
            blue: "text-blue-700 border-blue-100 bg-blue-50/70 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600",
            emerald: "text-emerald-700 border-emerald-100 bg-emerald-50/70 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600",
            amber: "text-amber-700 border-amber-100 bg-amber-50/70 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600",
            indigo: "text-indigo-700 border-indigo-100 bg-indigo-50/70 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600",
            slate: "text-slate-700 border-slate-200 bg-slate-50 group-hover:bg-slate-800 group-hover:text-white group-hover:border-slate-800",
          };
          return (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="group flex flex-col items-center text-center gap-2 focus:outline-none"
            >
              <div className="relative">
                <div
                  className={`hc-quick-orb hc-quick-orb-${tone} w-14 h-14 rounded-full border flex items-center justify-center shadow-xs transition-all duration-150 ${
                    iconTones[tone] || iconTones.blue
                  }`}
                >
                  {Icon && <Icon className="w-6 h-6" />}
                </div>
                {badge > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-slate-700 group-hover:text-blue-700 leading-tight px-1">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Digital Hostel ID Card Modal
 */
export function DigitalIdModal({ open, onClose, user }) {
  if (!open || !user) return null;
  const role = String(user.role || "STUDENT").toUpperCase();
  return (
    <Modal open={open} onClose={onClose} title="Digital Hostel ID Card" maxWidth="max-w-sm">
      <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-white">
        <div className="bg-gradient-to-tr from-slate-900 via-blue-800 to-blue-600 text-white p-5 text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase text-blue-200 mb-3">
            <Shield className="w-4 h-4" /> HostelConnect Campus ID
          </div>
          <div className="w-20 h-20 rounded-full bg-white text-blue-700 font-extrabold text-3xl flex items-center justify-center mx-auto shadow-md border-4 border-blue-300/50">
            {(user.name || "U").slice(0, 1).toUpperCase()}
          </div>
          <h3 className="text-lg font-extrabold mt-3 uppercase tracking-tight">{user.name}</h3>
          <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
            {role}
          </span>
        </div>
        <div className="p-5 space-y-2.5 text-xs">
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-400 font-medium">ID Number</span>
            <strong className="text-slate-900 font-mono">{user.studentId || user.employeeId || `HC-${user.id}`}</strong>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-400 font-medium">Hostel</span>
            <strong className="text-slate-900">{user.hostelBlock || "Central Campus"}</strong>
          </div>
          {user.roomNumber && (
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-400 font-medium">Room No.</span>
              <strong className="text-slate-900">{user.roomNumber}</strong>
            </div>
          )}
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-400 font-medium">Phone</span>
            <strong className="text-slate-900">{user.phone || "—"}</strong>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-slate-400 font-medium">Email</span>
            <strong className="text-slate-900 truncate max-w-[190px]">{user.email}</strong>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Material Dashboard-inspired ComplexStatisticsCard
 */
export function StatCard({ label, value, icon: Icon, hint, tone = "blue" }) {
  const gradients = {
    blue: "from-blue-700 to-blue-500 shadow-blue-500/35",
    amber: "from-amber-600 to-amber-400 shadow-amber-500/35",
    emerald: "from-emerald-600 to-emerald-400 shadow-emerald-500/35",
    indigo: "from-indigo-700 to-indigo-500 shadow-indigo-500/35",
    rose: "from-rose-600 to-rose-400 shadow-rose-500/35",
    slate: "from-slate-800 to-slate-600 shadow-slate-500/35",
  };
  const grad = gradients[tone] || gradients.blue;

  return (
    <div className="md-card mt-4 pt-3 pb-4 px-5 relative transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div
          className={`-mt-7 w-14 h-14 rounded-xl bg-gradient-to-tr ${grad} text-white shadow-lg flex items-center justify-center shrink-0`}
        >
          {Icon && <Icon className="w-6 h-6" />}
        </div>
        <div className="text-right pl-3">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{value}</p>
        </div>
      </div>
      <hr className="md-divider my-3" />
      <p className="text-xs text-slate-500 flex items-center gap-1.5 min-h-[16px]">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block shrink-0" />
        <span className="truncate">{hint || "Updated from live database"}</span>
      </p>
    </div>
  );
}

export function MaterialTableCard({
  title,
  subtitle,
  headerRight,
  action,
  className = "",
  tone = "blue",
  children,
}) {
  const gradients = {
    blue: "from-blue-700 to-blue-500 shadow-blue-500/25",
    indigo: "from-indigo-700 to-blue-600 shadow-indigo-500/25",
    slate: "from-slate-800 to-slate-700 shadow-slate-500/25",
  };
  const rightContent = headerRight || action;
  return (
    <div className={`md-card mt-6 overflow-visible min-w-0 ${className}`}>
      <div className="px-4">
        <div
          className={`-mt-5 rounded-xl bg-gradient-to-tr ${gradients[tone] || gradients.blue} text-white px-5 py-4 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2`}
        >
          <div>
            <h2 className="text-base font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-blue-100 mt-0.5">{subtitle}</p>}
          </div>
          {rightContent && <div className="shrink-0">{rightContent}</div>}
        </div>
      </div>
      <div className="pt-3">{children}</div>
    </div>
  );
}

export function MaterialBarChartCard({ title, subtitle, dataMap, tone = "blue", footerText = "Live hostel metrics" }) {
  const entries = Object.entries(dataMap || {});
  const max = Math.max(...entries.map(([, v]) => v), 1);

  const gradients = {
    blue: "from-blue-700 to-blue-500 shadow-blue-500/30",
    emerald: "from-emerald-600 to-teal-500 shadow-emerald-500/30",
    slate: "from-slate-800 to-slate-700 shadow-slate-500/30",
  };

  return (
    <div className="md-card mt-6 p-4 flex flex-col">
      <div className={`-mt-8 rounded-xl bg-gradient-to-tr ${gradients[tone] || gradients.blue} text-white p-4 shadow-lg`}>
        {entries.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-xs text-white/75">
            No data recorded yet
          </div>
        ) : (
          <div className="h-44 flex items-end justify-around gap-2 pt-4 pb-1 px-1">
            {entries.slice(0, 7).map(([label, val]) => {
              const pct = Math.max(Math.round((val / max) * 100), 8);
              return (
                <div key={label} className="flex-1 flex flex-col items-center h-full justify-end group min-w-0">
                  <span className="text-[11px] font-bold text-white/95 mb-1 tabular-nums">{val}</span>
                  <div className="w-full max-w-[26px] h-28 flex items-end bg-white/15 rounded-t-md overflow-hidden">
                    <div
                      className="w-full bg-white/90 group-hover:bg-white rounded-t-md transition-all duration-300"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-white/85 mt-1.5 truncate max-w-full text-center" title={label}>
                    {label.replaceAll("_", " ")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="pt-4 px-1 flex-1 flex flex-col">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        <hr className="md-divider my-3 mt-auto" />
        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" /> {footerText}
        </p>
      </div>
    </div>
  );
}

export function Alert({ type = "error", message, onClose }) {
  if (!message) return null;
  const isErr = type === "error";
  return (
    <div
      className={`mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm shadow-xs ${
        isErr
          ? "bg-rose-50 border-rose-200 text-rose-800"
          : "bg-emerald-50 border-emerald-200 text-emerald-800"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isErr ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
        <span>{message}</span>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function LoadingSpinner({ text = "Loading data..." }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-slate-500 text-sm">
      <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
      <span>{text}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-12 px-4">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/25 flex items-center justify-center mx-auto mb-3">
        {Icon ? <Icon className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-2xl" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className={`bg-white rounded-2xl border border-slate-200 shadow-2xl w-full ${maxWidth} overflow-hidden my-auto`}>
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", tone = "blue", busy, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      <div className="flex justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm disabled:opacity-50 ${
            tone === "danger"
              ? "bg-gradient-to-tr from-rose-600 to-rose-500 hover:from-rose-700 hover:to-rose-600"
              : "bg-gradient-to-tr from-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-600"
          }`}
        >
          {busy ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export const formatDateTime = (dt) => {
  if (!dt) return "—";
  try {
    return new Date(dt).toLocaleString();
  } catch {
    return String(dt);
  }
};

export const formatDateOnly = (dt) => {
  if (!dt) return "—";
  try {
    const raw = String(dt).trim();
    const datePart = raw.includes("T") ? raw.split("T")[0] : raw.slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
    const parsed = match
      ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      : new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(dt);
  }
};

const CAL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const CAL_WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const toIsoDateString = (year, monthIndex, day) =>
  `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export function CalendarDatePicker({
  value = "",
  onChange,
  min = "",
  placeholder = "Select date (DD-MM-YYYY)",
  required = false,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(
    () => toIsoDateString(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const parsedSelected = useMemo(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").slice(0, 10));
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
  }, [value]);

  const initialAnchor = parsedSelected || (() => {
    const minMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(min || "").slice(0, 10));
    if (minMatch) return { year: Number(minMatch[1]), month: Number(minMatch[2]) - 1 };
    return { year: today.getFullYear(), month: today.getMonth() };
  })();

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);

  useEffect(() => {
    if (parsedSelected) {
      setViewYear(parsedSelected.year);
      setViewMonth(parsedSelected.month);
    }
  }, [parsedSelected]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const years = useMemo(() => {
    const start = Math.min(today.getFullYear() - 1, viewYear);
    const end = Math.max(today.getFullYear() + 5, viewYear + 2);
    const list = [];
    for (let y = start; y <= end; y += 1) list.push(y);
    return list;
  }, [today, viewYear]);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const shiftMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const selectDate = (iso) => {
    if (min && iso < min) return;
    onChange(iso);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="hc-cal-trigger w-full h-10 px-3 rounded-xl text-sm flex items-center justify-between gap-2 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span className={value ? "font-medium" : "text-slate-400"}>
          {value ? formatDateOnly(value) : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
      </button>

      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="hc-cal-popover absolute left-0 top-full mt-2 z-50 w-72 rounded-2xl p-3.5"
        >
          <div className="flex items-center justify-between gap-1.5 mb-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="hc-cal-nav w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="Select month"
                className="hc-cal-select h-8 px-2 rounded-lg text-xs font-semibold flex-1 min-w-0 cursor-pointer"
              >
                {CAL_MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="Select year"
                className="hc-cal-select h-8 px-2 rounded-lg text-xs font-semibold w-20 cursor-pointer"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="hc-cal-nav w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {CAL_WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[11px] font-semibold text-slate-400 py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = toIsoDateString(viewYear, viewMonth, day);
              const isDisabled = Boolean(min && iso < min);
              const isSelected = value && String(value).slice(0, 10) === iso;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => selectDate(iso)}
                  className={`h-8 rounded-lg text-xs font-medium flex items-center justify-center transition-all ${
                    isDisabled
                      ? "hc-cal-day-disabled"
                      : isSelected
                      ? "hc-cal-day-selected"
                      : isToday
                      ? "hc-cal-day hc-cal-day-today"
                      : "hc-cal-day"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-200/70 text-[11px]">
            <button
              type="button"
              disabled={Boolean(min && todayIso < min)}
              onClick={() => {
                setViewYear(today.getFullYear());
                setViewMonth(today.getMonth());
                selectDate(todayIso);
              }}
              className="font-semibold text-blue-600 hover:underline disabled:opacity-40"
            >
              Today
            </button>
            <div className="flex items-center gap-3">
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="font-semibold text-slate-500 hover:text-rose-500"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
