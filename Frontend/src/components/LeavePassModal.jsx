import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";
import { Modal, StatusBadge, formatDateOnly, formatDateTime } from "./UiComponents";

export function buildQrPayload(leave) {
  if (!leave?.qrToken) return "";
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/verify-leave?token=${encodeURIComponent(leave.qrToken)}`;
  }
  return leave.qrToken;
}

export async function downloadLeavePassPdf(leave, qrDataUrl) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const qrImg =
    qrDataUrl ||
    (await QRCode.toDataURL(buildQrPayload(leave), {
      width: 320,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    }));

  // Header band
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("HOSTELCONNECT - DIGITAL LEAVE PASS", 14, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("SISTec Hostel Administration • Approved Gate Exit & Leave Authorization", 14, 23);

  // Pass badge bar
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(14, 41, 182, 16, 3, 3, "FD");
  doc.setTextColor(6, 95, 70);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`PASS CODE: ${leave.passCode || "—"}`, 19, 49);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Leave Ref: ${leave.leaveCode}   |   Status: ${leave.status}`, 19, 54);
  doc.text(`Issued: ${formatDateTime(leave.passGeneratedAt || leave.reviewedAt)}`, 125, 51);

  // QR block on right
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(142, 64, 54, 68, 3, 3, "FD");
  doc.addImage(qrImg, "PNG", 147, 68, 44, 44);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("SECURITY QR SCAN", 169, 118, { align: "center" });
  doc.setFont("courier", "normal");
  doc.setFontSize(7.5);
  doc.text(leave.qrToken || "", 169, 124, { align: "center" });

  // Student info section (left)
  let y = 68;
  const drawField = (label, value, x = 14, maxW = 122) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), x, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(String(value || "—"), maxW);
    doc.text(lines, x, y);
    y += lines.length * 4.8 + 2.5;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text("STUDENT INFORMATION", 14, y);
  y += 6;

  drawField("Student Name", leave.studentName);
  drawField("Enrollment Number", leave.enrollmentNumber);
  drawField("Branch / Course", leave.branch);
  drawField("Hostel & Room", `${leave.hostelName || "—"} • Room ${leave.roomNumber || "—"}`);
  drawField("Student Mobile", leave.mobileNumber);

  // Leave Details section full width
  y = Math.max(y, 140);
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text("APPROVED LEAVE SCHEDULE & DESTINATION", 14, y);
  y += 7;

  const col1X = 14;
  const col2X = 110;
  const startY = y;

  drawField("Leave Type", leave.leaveType, col1X, 88);
  drawField("Departure Date", formatDateOnly(leave.departureDateTime), col1X, 88);
  drawField("Destination City", leave.city, col1X, 88);
  drawField("Destination Address", leave.destinationAddress, col1X, 88);
  const leftEndY = y;

  y = startY;
  drawField("Contact During Leave", leave.contactDuringLeave, col2X, 85);
  drawField("Expected Return Date", formatDateOnly(leave.expectedReturnDateTime), col2X, 85);
  drawField("Parent/Guardian (Record Only)", `${leave.parentName || "—"} (${leave.parentMobile || "—"})`, col2X, 85);
  drawField("Reason for Leave", leave.reason, col2X, 85);
  y = Math.max(leftEndY, y) + 2;

  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 8;

  // Warden Authorization box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, 182, 44, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("WARDEN APPROVAL & DECLARATION", 19, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Approved By: ${leave.reviewedByName || "Hostel Warden"}   |   Approved At: ${formatDateTime(leave.reviewedAt)}`, 19, y + 14);
  const remarksLines = doc.splitTextToSize(`Warden Remarks: ${leave.wardenRemarks || "Approved"}`, 172);
  doc.text(remarksLines, 19, y + 20);
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const declLines = doc.splitTextToSize(
    "Declaration: I have conveyed the same to my parents / guardians and we jointly take complete responsibility of my going out of hostel. In case if any untoward incidence occurs with me I will be solely responsible for the same, the Institute administration will not be held responsible for that.",
    172
  );
  doc.text(declLines, 19, y + 28);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("Security Gate Staff: Verify pass via QR scan or Pass Code at HostelConnect Gate Portal.", 105, 285, { align: "center" });

  doc.save(`${leave.passCode || leave.leaveCode || "HostelLeavePass"}.pdf`);
}

export default function LeavePassModal({ open, onClose, leave }) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open || !leave?.qrToken) {
      setQrDataUrl("");
      return;
    }
    let mounted = true;
    QRCode.toDataURL(buildQrPayload(leave), {
      width: 280,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, [open, leave]);

  if (!leave) return null;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadLeavePassPdf(leave, qrDataUrl);
    } finally {

      setDownloading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Digital Leave Pass — ${leave.passCode || leave.leaveCode}`} maxWidth="max-w-3xl">
      <div className="space-y-5">
        {/* Official Pass Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-sky-700 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-200 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              HostelConnect Official Gate Pass
            </div>
            <h3 className="text-xl font-extrabold tracking-tight mt-1">{leave.passCode || "PASS PENDING"}</h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Leave Ref: <span className="font-mono font-semibold">{leave.leaveCode}</span> • Generated {formatDateTime(leave.passGeneratedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <StatusBadge status={leave.status} />
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 shadow-md disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-blue-600" />
              {downloading ? "Preparing PDF..." : "Download PDF"}
            </button>
          </div>
        </div>

        {/* Main Pass Grid + QR */}
        <div className="grid md:grid-cols-3 gap-5 items-start">
          <div className="md:col-span-2 space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                <User className="w-4 h-4" /> Student Details
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Student Name</span>
                  <span className="font-bold text-slate-900 text-sm">{leave.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Enrollment Number</span>
                  <span className="font-mono font-bold text-slate-900">{leave.enrollmentNumber || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Branch</span>
                  <span className="font-semibold text-slate-800">{leave.branch || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Hostel & Room</span>
                  <span className="font-semibold text-slate-800">{leave.hostelName} • Room {leave.roomNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Student Mobile</span>
                  <span className="font-semibold text-slate-800">{leave.mobileNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Contact During Leave</span>
                  <span className="font-semibold text-slate-800">{leave.contactDuringLeave}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <Calendar className="w-4 h-4" /> Approved Leave Schedule
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Leave Type</span>
                  <span className="font-bold text-slate-900">{leave.leaveType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">City</span>
                  <span className="font-bold text-slate-900">{leave.city}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Departure Date</span>
                  <span className="font-semibold text-emerald-700">{formatDateOnly(leave.departureDateTime)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Expected Return Date</span>
                  <span className="font-semibold text-amber-700">{formatDateOnly(leave.expectedReturnDateTime)}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Destination Address</span>
                  <span className="font-medium text-slate-800">{leave.destinationAddress}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block">Reason</span>
                  <span className="font-medium text-slate-800">{leave.reason}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-500" /> Parent/Guardian (Record Only):
                </span>
                <span className="font-semibold text-slate-900">
                  {leave.parentName} • {leave.parentMobile}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
                <span className="text-slate-500">Approved By Warden:</span>
                <span className="font-bold text-emerald-700">
                  {leave.reviewedByName || "Hostel Warden"} ({formatDateTime(leave.reviewedAt)})
                </span>
              </div>
              {leave.wardenRemarks && (
                <p className="text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                  <span className="font-semibold">Warden Remarks:</span> {leave.wardenRemarks}
                </p>
              )}
              {(leave.checkedOutAt || leave.returnedAt) && (
                <div className="pt-1 text-[11px] text-blue-700 font-semibold">
                  {leave.checkedOutAt && <span>Gate Exit: {formatDateTime(leave.checkedOutAt)}</span>}
                  {leave.checkedOutAt && leave.returnedAt && <span> • </span>}
                  {leave.returnedAt && <span>Returned: {formatDateTime(leave.returnedAt)}</span>}
                </div>
              )}
            </div>
          </div>

          {/* QR Code Column */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-white text-center space-y-3 shadow-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
              <QrCode className="w-3.5 h-3.5" /> Gate Security QR
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 inline-block mx-auto">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR Code for ${leave.passCode}`} className="w-44 h-44 mx-auto" />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">Generating QR...</div>
              )}
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Unique QR Verification Token</p>
              <p className="font-mono text-xs font-bold text-slate-900 break-all mt-0.5">{leave.qrToken}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-start gap-1.5 text-left">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>Present this Digital Leave Pass or downloaded PDF at the hostel security gate for verification.</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
