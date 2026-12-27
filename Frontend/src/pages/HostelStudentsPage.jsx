import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Edit,
  GraduationCap,
  Phone,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import apiClient from "../api/client";
import {
  Alert,
  EmptyState,
  LoadingSpinner,
  MaterialTableCard,
  Modal,
  PageHeader,
  formatDateTime,
} from "../components/UiComponents";

const EMPTY_FORM = {
  name: "",
  studentId: "",
  email: "",
  phone: "",
  hostelBlock: "",
  roomNumber: "",
  course: "",
  academicYear: "1st Year",
  guardianPhone: "",
  password: "",
  active: true,
};

export default function HostelStudentsPage() {
  const [students, setStudents] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [hostelFilter, setHostelFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: "", message: "" });
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      apiClient.get("/warden/students"),
      apiClient.get("/hostels").catch(() => ({ data: [] })),
    ])
      .then(([sRes, hRes]) => {
        setStudents(sRes.data || []);
        setHostels(hRes.data || []);
      })
      .catch((err) => setAlert({ type: "error", message: err.message || "Failed to load hostel students." }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const selectedHostel = hostels.find(
      (h) => h.name?.toLowerCase() === String(form.hostelBlock || "").toLowerCase()
    );
    if (!selectedHostel) {
      setRooms([]);
      return;
    }
    apiClient
      .get(`/hostels/${selectedHostel.id}/rooms`)
      .then((res) => setRooms(res.data || []))
      .catch(() => setRooms([]));
  }, [form.hostelBlock, hostels]);

  const openCreate = () => {
    setEditId(null);
    setForm({
      ...EMPTY_FORM,
      hostelBlock: hostels[0]?.name || "Takshila Hostel",
    });
    setModalOpen(true);
  };

  const openEdit = (st) => {
    setEditId(st.id);
    setForm({
      name: st.name || "",
      studentId: st.studentId || "",
      email: st.email || "",
      phone: st.phone || "",
      hostelBlock: st.hostelBlock || "",
      roomNumber: st.roomNumber || "",
      course: st.branch || "",
      academicYear: st.academicYear || "1st Year",
      guardianPhone: st.guardianPhone || "",
      password: "",
      active: st.active !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setAlert({ type: "", message: "" });
    try {
      const payload = { ...form, role: "STUDENT" };
      if (editId) {
        const { data } = await apiClient.put(`/warden/students/${editId}`, payload);
        setAlert({ type: "success", message: `Student record updated for ${data.name}.` });
      } else {
        const { data } = await apiClient.post("/warden/students", payload);
        setAlert({
          type: "success",
          message: `Registered ${data.name} (${data.studentId}) in ${data.hostelBlock || "hostel"}.`,
        });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setAlert({ type: "error", message: err.message || "Failed to save student record." });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (st) => {
    try {
      await apiClient.put(`/warden/students/${st.id}`, { active: st.active === false });
      setAlert({
        type: "success",
        message: `${st.name} account ${st.active === false ? "activated" : "deactivated"}.`,
      });
      loadData();
    } catch (err) {
      setAlert({ type: "error", message: err.message || "Could not update account status." });
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchHostel =
        hostelFilter === "ALL" ||
        String(s.hostelBlock || "").toLowerCase() === hostelFilter.toLowerCase();
      const matchSearch =
        !q ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.studentId || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q) ||
        (s.roomNumber || "").toLowerCase().includes(q) ||
        (s.branch || "").toLowerCase().includes(q) ||
        (s.hostelBlock || "").toLowerCase().includes(q);
      return matchHostel && matchSearch;
    });
  }, [students, hostelFilter, search]);

  const hostelNames = useMemo(() => {
    const set = new Set(hostels.map((h) => h.name).filter(Boolean));
    students.forEach((s) => {
      if (s.hostelBlock) set.add(s.hostelBlock);
    });
    return Array.from(set);
  }, [hostels, students]);

  return (
    <div>
      <PageHeader
        title="Hostel Students Directory"
        subtitle="Sagar Institute of Science, Technology & Research (SISTec-R), Ratibad Campus — Register & view all verified hostel students"
        action={
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <UserPlus className="w-4 h-4" /> Register Student
          </button>
        }
      />

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: "", message: "" })} />

      {/* Search & Hostel Filter Bar */}
      <div className="md-card p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={hostelFilter}
              onChange={(e) => setHostelFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="ALL">All Hostels ({students.length})</option>
              {hostelNames.map((name) => (
                <option key={name} value={name}>
                  {name} ({students.filter((s) => String(s.hostelBlock || "").toLowerCase() === name.toLowerCase()).length})
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Showing {filteredStudents.length} of {students.length} students
          </span>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, enrollment no, room, branch..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </div>

      <MaterialTableCard
        title="All Registered Hostel Students"
        subtitle="Complete directory across Takshila, Tejaswini, Nalanda & campus hostels"
      >
        {loading ? (
          <LoadingSpinner />
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No hostel students match your filter"
            description="Click 'Register Student' above to add a verified SISTec-R Ratibad hostel student."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Student Name & Email</th>
                  <th className="py-3.5 px-4">Enrollment & Branch</th>
                  <th className="py-3.5 px-4">Hostel & Room</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-slate-900 text-sm">{st.name}</p>
                      <p className="text-slate-500">{st.email}</p>
                      <p className="text-[11px] text-slate-400">Added: {formatDateTime(st.createdAt)}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-blue-600 block">{st.studentId || "—"}</span>
                      <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        {st.branch || "Branch not set"}
                        {st.academicYear ? ` • ${st.academicYear}` : ""}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 block">{st.hostelBlock || "Unassigned"}</span>
                      <span className="text-slate-500">Room {st.roomNumber || "N/A"}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-800 font-medium flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {st.phone || "No phone"}
                      </span>
                      {st.guardianPhone && (
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          Guardian: {st.guardianPhone}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleStatus(st)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          st.active !== false
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                        title="Click to activate or deactivate student account"
                      >
                        {st.active !== false ? "ACTIVE" : "DISABLED"}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(st)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-semibold inline-flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MaterialTableCard>

      {/* Register / Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? `Edit Student — ${form.name}` : "Register SISTec-R Hostel Student"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Aarav Mehta"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Number *</label>
              <input
                required
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                placeholder="e.g., 0187CS231042"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus / Student Email *</label>
              <input
                required
                disabled={Boolean(editId)}
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@hostelconnect.edu"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel *</label>
              {hostels.length > 0 ? (
                <select
                  required
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value, roomNumber: "" })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Select hostel</option>
                  {hostels.map((h) => (
                    <option key={h.id} value={h.name}>
                      {h.name} ({h.type})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={form.hostelBlock}
                  onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })}
                  placeholder="Takshila Hostel"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number *</label>
              {rooms.length > 0 ? (
                <select
                  required
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Select room</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.roomNumber}>
                      Fl {r.floor} — Room {r.roomNumber}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  placeholder="104"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Branch / Course</label>
              <input
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                placeholder="e.g., B.Tech Computer Science"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year</label>
              <select
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Phone</label>
              <input
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="Optional record phone"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {editId ? "Reset Password (optional)" : "Password (default: Student@123)"}
              </label>
              <input
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editId ? "Leave blank to keep unchanged" : "Leave blank for Student@123"}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Student account active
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
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white text-xs font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : editId ? "Save Changes" : "Register Student"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
