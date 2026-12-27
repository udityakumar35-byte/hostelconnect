import React, { useEffect, useState } from "react";
import { Building2, Calendar, Clock, Image as ImageIcon, User, Video, Wrench } from "lucide-react";
import apiClient, { resolveMediaUrl } from "../api/client";
import { LoadingSpinner, Modal, PriorityBadge, StatusBadge, formatDateTime } from "./UiComponents";

export default function ComplaintDetailModal({ complaintId, open, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !complaintId) return;
    setLoading(true);
    setError("");
    apiClient
      .get(`/complaints/${complaintId}`)
      .then((res) => setDetail(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [open, complaintId]);

  return (
    <Modal open={open} onClose={onClose} title={detail ? `Complaint ${detail.complaintCode}` : "Complaint Details"}>
      {loading && <LoadingSpinner />}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {!loading && detail && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{detail.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {detail.categoryName} • Submitted {formatDateTime(detail.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={detail.priority} />
              <StatusBadge status={detail.status} />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700 leading-relaxed">
            {detail.description}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-white">
              <span className="text-slate-400 flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> Location</span>
              <strong className="text-slate-900 text-sm block mt-1">
                {detail.hostelBlock} • Rm {detail.roomNumber}
              </strong>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-white">
              <span className="text-slate-400 flex items-center gap-1"><User className="w-3.5 h-3.5" /> Student</span>
              <strong className="text-slate-900 text-sm block mt-1">{detail.studentName}</strong>
              <span className="text-slate-500">{detail.studentCode || detail.studentPhone || ""}</span>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-white">
              <span className="text-slate-400 flex items-center gap-1"><Wrench className="w-3.5 h-3.5" /> Assigned Staff</span>
              <strong className="text-slate-900 text-sm block mt-1">
                {detail.assignedStaffName || "Not yet assigned"}
              </strong>
              {detail.assignedStaffSpecialty && <span className="text-slate-500">{detail.assignedStaffSpecialty}</span>}
            </div>
          </div>

          {(detail.imageUrl || detail.videoUrl) && (
            <div className="space-y-4">
              {detail.imageUrl && (
                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600" /> Uploaded Photo Evidence
                  </p>
                  {/\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(detail.imageUrl) ? (
                    <video
                      src={resolveMediaUrl(detail.imageUrl)}
                      controls
                      className="w-full max-h-80 rounded-xl border border-slate-200 bg-black"
                    />
                  ) : (
                    <img
                      src={resolveMediaUrl(detail.imageUrl)}
                      alt="Complaint evidence"
                      className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-slate-100"
                    />
                  )}
                </div>
              )}
              {detail.videoUrl && (
                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-600" /> Uploaded Video Evidence
                  </p>
                  <video
                    src={resolveMediaUrl(detail.videoUrl)}
                    controls
                    className="w-full max-h-80 rounded-xl border border-slate-200 bg-black"
                  />
                </div>
              )}
            </div>
          )}

          {(detail.wardenRemarks || detail.resolutionNotes) && (
            <div className="grid sm:grid-cols-2 gap-3">
              {detail.wardenRemarks && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-xs">
                  <span className="font-semibold text-blue-800 block mb-1">Warden Remarks</span>
                  <p className="text-blue-900">{detail.wardenRemarks}</p>
                </div>
              )}
              {detail.resolutionNotes && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100 text-xs">
                  <span className="font-semibold text-emerald-800 block mb-1">Resolution Details</span>
                  <p className="text-emerald-900">{detail.resolutionNotes}</p>
                </div>
              )}
            </div>
          )}

          {detail.history?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" /> Status Timeline
              </p>
              <div className="space-y-3 border-l-2 border-blue-100 pl-4 ml-1.5">
                {detail.history.map((h, idx) => (
                  <div key={idx} className="relative text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 absolute -left-[21px] top-1 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={h.newStatus} />
                      <span className="text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDateTime(h.changedAt)}
                      </span>
                      <span className="text-slate-500">by {h.changedByName}</span>
                    </div>
                    {h.remarks && <p className="text-slate-600 mt-1">{h.remarks}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
