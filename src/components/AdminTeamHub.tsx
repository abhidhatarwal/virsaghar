"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  ALL_CAPABILITIES,
  CAPABILITY_LABELS,
  DEPARTMENT_CONFIG,
  DEPARTMENT_LIST,
  resolveCapabilities,
} from "@/lib/departments";
import type {
  DepartmentKey,
  StaffActivityLog,
  StaffProfile,
  StaffTask,
} from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

type WorkspaceDept = Exclude<DepartmentKey, "executive">;

export function AdminTasksView({
  onStatusBanner,
}: {
  onStatusBanner: (msg: string) => void;
}) {
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDept, setTaskDept] = useState<DepartmentKey>("inventory_dispatch");
  const [taskPriority, setTaskPriority] = useState<"low" | "normal" | "high">("normal");
  const [taskFilterDept, setTaskFilterDept] = useState<string>("all");

  const loadTasks = useCallback(async () => {
    const res = await fetch("/api/portal/tasks", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { tasks: StaffTask[] };
      setTasks(d.tasks || []);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch("/api/portal/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: taskTitle,
        description: taskDesc,
        department: taskDept,
        priority: taskPriority,
      }),
    });
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      onStatusBanner("Task assigned to department.");
      void loadTasks();
    }
  };

  const handleUpdateTaskStatus = async (
    id: string,
    status: "open" | "in_progress" | "done"
  ) => {
    const res = await fetch("/api/portal/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) void loadTasks();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          Department Handoffs
        </p>
        <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">Tasks</h1>
      </div>

      <form onSubmit={handleCreateTask} className={`${cardCls} p-6 space-y-3`}>
        <h2 className="text-sm font-semibold">Assign New Task</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Task title (e.g. Restock Size 7 Crimson Bridal)"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className={`${inputCls} sm:col-span-2`}
          />
          <select
            value={taskDept}
            onChange={(e) => setTaskDept(e.target.value as DepartmentKey)}
            className={inputCls}
          >
            {DEPARTMENT_LIST.map((d) => (
              <option key={d.key} value={d.key}>
                Assign: {d.shortName}
              </option>
            ))}
          </select>
        </div>
        <div className="grid sm:grid-cols-4 gap-3">
          <input
            placeholder="Details / Order # / Notes"
            value={taskDesc}
            onChange={(e) => setTaskDesc(e.target.value)}
            className={`${inputCls} sm:col-span-2`}
          />
          <select
            value={taskPriority}
            onChange={(e) =>
              setTaskPriority(e.target.value as "low" | "normal" | "high")
            }
            className={inputCls}
          >
            <option value="normal">Normal Priority</option>
            <option value="high">High Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon"
          >
            Create Task
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All Departments" },
          ...DEPARTMENT_LIST.map((d) => ({ key: d.key, label: d.shortName })),
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTaskFilterDept(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
              taskFilterDept === f.key
                ? "bg-charcoal text-ivory border-charcoal"
                : "bg-white border-neutral-200 text-neutral-600"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {tasks.filter((t) => taskFilterDept === "all" || t.department === taskFilterDept)
          .length === 0 ? (
          <div className={`${cardCls} p-8 text-center text-xs text-neutral-500`}>
            No tasks in this view yet.
          </div>
        ) : (
          tasks
            .filter((t) => taskFilterDept === "all" || t.department === taskFilterDept)
            .map((t) => (
              <div
                key={t.id}
                className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        DEPARTMENT_CONFIG[t.department]?.badgeCls
                      }`}
                    >
                      {DEPARTMENT_CONFIG[t.department]?.shortName}
                    </span>
                    {t.priority === "high" && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-medium">
                        High Priority
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-sm text-charcoal">{t.title}</p>
                  {t.description && <p className="text-neutral-600">{t.description}</p>}
                  <p className="text-[11px] text-neutral-400">
                    Assigned by {t.created_by_email}
                  </p>
                </div>

                <select
                  value={t.status}
                  onChange={(e) =>
                    void handleUpdateTaskStatus(
                      t.id,
                      e.target.value as "open" | "in_progress" | "done"
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-[#FAF8F4] text-xs"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            ))
        )}
      </div>
    </div>
  );
}

export function AdminTeamDirectoryView({
  user,
  onStatusBanner,
  embedded = false,
}: {
  user: AuthUser;
  onStatusBanner: (msg: string) => void;
  embedded?: boolean;
}) {
  const isExecutive = user.role === "admin";
  const [staff, setStaff] = useState<StaffProfile[]>([]);

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffDept, setNewStaffDept] = useState<WorkspaceDept>("brand_marketing");
  const [newStaffTitle, setNewStaffTitle] = useState("");

  const [editingStaff, setEditingStaff] = useState<StaffProfile | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<StaffProfile | null>(null);
  const [editStaffDept, setEditStaffDept] = useState<DepartmentKey>("brand_marketing");
  const [editStaffTitle, setEditStaffTitle] = useState("");
  const [editStaffPassword, setEditStaffPassword] = useState("");

  useEffect(() => {
    if (!selectedStaff) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedStaff(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedStaff]);

  const loadStaff = useCallback(async () => {
    const res = await fetch("/api/portal/staff", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { staff: StaffProfile[] };
      setStaff(d.staff || []);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/portal/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
        department: newStaffDept,
        job_title: newStaffTitle,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setShowAddStaff(false);
      setNewStaffName("");
      setNewStaffEmail("");
      setNewStaffPassword("");
      setNewStaffTitle("");
      onStatusBanner("Staff profile created cleanly.");
      void loadStaff();
    } else {
      onStatusBanner(d.error || "Unable to create staff profile.");
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    const res = await fetch("/api/portal/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: editingStaff.user_id,
        department: editStaffDept,
        job_title: editStaffTitle,
        ...(editStaffPassword.trim() ? { new_password: editStaffPassword.trim() } : {}),
      }),
    });
    if (res.ok) {
      setEditingStaff(null);
      setEditStaffPassword("");
      onStatusBanner(`Updated access for ${editingStaff.full_name}.`);
      void loadStaff();
    }
  };

  const handleToggleStaffActive = async (member: StaffProfile) => {
    const res = await fetch("/api/portal/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: member.user_id,
        is_active: !member.is_active,
      }),
    });
    if (res.ok) {
      onStatusBanner(`${member.full_name} ${member.is_active ? "paused" : "reactivated"}.`);
      void loadStaff();
    }
  };

  return (
    <div className="space-y-6">
      {!embedded ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
              Staff &amp; Role Management
            </p>
            <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
              Team Directory ({staff.length})
            </h1>
          </div>
          {isExecutive && (
            <button
              type="button"
              onClick={() => setShowAddStaff((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
              Staff &amp; Role Management
            </p>
            <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
              Team Directory ({staff.length})
            </h2>
          </div>
          {isExecutive && (
            <button
              type="button"
              onClick={() => setShowAddStaff((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>
      )}

      {showAddStaff && isExecutive && (
        <form
          onSubmit={handleCreateStaff}
          className={`${cardCls} p-6 space-y-4 border-maroon/30`}
        >
          <h2 className="text-sm font-semibold">Provision New Team Member</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              required
              placeholder="Full Name"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              className={inputCls}
            />
            <input
              type="email"
              required
              placeholder="work-email@virsaghar.shop"
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              className={inputCls}
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (8+ chars)"
              value={newStaffPassword}
              onChange={(e) => setNewStaffPassword(e.target.value)}
              className={inputCls}
            />
            <select
              value={newStaffDept}
              onChange={(e) => setNewStaffDept(e.target.value as WorkspaceDept)}
              className={inputCls}
            >
              {DEPARTMENT_LIST.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.name} (Under {d.podLeader})
                </option>
              ))}
            </select>
            <input
              placeholder="Designation (e.g. Dispatch Executive)"
              value={newStaffTitle}
              onChange={(e) => setNewStaffTitle(e.target.value)}
              className={inputCls}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark"
            >
              Create Account
            </button>
          </div>
        </form>
      )}

      {editingStaff && isExecutive && (
        <form
          onSubmit={handleUpdateStaff}
          className={`${cardCls} p-6 space-y-4 border-charcoal/30`}
        >
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold">
              Edit Staff Access: {editingStaff.full_name}
            </h2>
            <button
              type="button"
              onClick={() => setEditingStaff(null)}
              className="text-neutral-400 hover:text-charcoal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {editingStaff.role !== "admin" && (
              <select
                value={editStaffDept}
                onChange={(e) => setEditStaffDept(e.target.value as DepartmentKey)}
                className={inputCls}
              >
                {DEPARTMENT_LIST.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
            <input
              placeholder="Designation"
              value={editStaffTitle}
              onChange={(e) => setEditStaffTitle(e.target.value)}
              className={inputCls}
            />
            <input
              type="password"
              placeholder="Reset Password (optional)"
              value={editStaffPassword}
              onChange={(e) => setEditStaffPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon"
          >
            Save Changes
          </button>
        </form>
      )}

      <div className={`${cardCls} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-neutral-100 bg-neutral-50/80 text-[10px] uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Designation</th>
                <th className="p-4">Department</th>
                <th className="p-4">Email</th>
                <th className="p-4">Status</th>
                {isExecutive && <th className="p-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {staff.map((m) => {
                const meta = DEPARTMENT_CONFIG[m.department] || DEPARTMENT_CONFIG.executive;
                return (
                  <tr key={m.user_id} className="hover:bg-[#FAF8F4]">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => setSelectedStaff(m)}
                        className="font-semibold text-charcoal hover:text-maroon hover:underline underline-offset-2 text-left transition-colors"
                      >
                        {m.full_name}
                      </button>
                    </td>
                    <td className="p-4 text-maroon font-medium">{m.job_title}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${meta.badgeCls}`}>
                        {meta.shortName}
                      </span>
                    </td>
                    <td className="p-4 text-neutral-500">{m.email}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          m.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {m.is_active ? "Active" : "Paused"}
                      </span>
                    </td>
                    {isExecutive && (
                      <td className="p-4 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStaff(m);
                            setEditStaffDept(m.department);
                            setEditStaffTitle(m.job_title);
                            setEditStaffPassword("");
                          }}
                          className="px-2.5 py-1 rounded-lg border border-neutral-200 hover:border-charcoal text-[11px]"
                        >
                          Edit
                        </button>
                        {m.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => void handleToggleStaffActive(m)}
                            className="px-2.5 py-1 rounded-lg border border-neutral-200 hover:border-maroon text-maroon text-[11px]"
                          >
                            {m.is_active ? "Pause" : "Enable"}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Member Profile Modal (Opened when clicking any name in Directory) */}
      {selectedStaff && (() => {
        const meta =
          DEPARTMENT_CONFIG[selectedStaff.department] || DEPARTMENT_CONFIG.executive;
        const emailLower = selectedStaff.email.toLowerCase();
        const manager = selectedStaff.reports_to_email
          ? staff.find(
              (s) => s.email.toLowerCase() === selectedStaff.reports_to_email.toLowerCase()
            ) || null
          : null;
        const directReports = staff.filter((s) => {
          if (s.user_id === selectedStaff.user_id) return false;
          if (emailLower === "abhi@virsaghar.shop") {
            return (
              s.reports_to_email.toLowerCase() === "abhi@virsaghar.shop" ||
              s.department === "brand_marketing" ||
              s.department === "tech_support"
            );
          }
          if (emailLower === "bharat@virsaghar.shop") {
            return (
              s.reports_to_email.toLowerCase() === "bharat@virsaghar.shop" ||
              s.department === "inventory_dispatch" ||
              s.department === "finance_accounts"
            );
          }
          return s.reports_to_email.toLowerCase() === emailLower;
        });

        const resolvedCaps = resolveCapabilities(
          selectedStaff.role,
          selectedStaff.department,
          selectedStaff.custom_permissions
        );

        const fmtDate = (iso?: string | null) => {
          if (!iso) return "—";
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
          return d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedStaff(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl border border-neutral-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Identity Header */}
              <div className="bg-gradient-to-r from-[#26231F] via-[#4A2026] to-[#762F38] px-6 py-6 relative">
                <button
                  type="button"
                  onClick={() => setSelectedStaff(null)}
                  aria-label="Close profile"
                  className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 text-[#FAF6EC] hover:bg-white/20 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pr-8">
                  <div className="w-16 h-16 rounded-2xl bg-[#762F38] border-2 border-[#E8C778]/70 flex items-center justify-center text-2xl font-bold text-[#E8C778] shrink-0">
                    {selectedStaff.full_name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="editorial-heading text-2xl sm:text-3xl font-bold text-[#E8C778] leading-tight">
                        {selectedStaff.full_name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8C778] text-[#26231F] text-[10px] font-bold uppercase tracking-wider">
                        {selectedStaff.job_title}
                      </span>
                    </div>
                    <p className="text-xs text-[#FAF6EC]/90 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#E8C778]" />
                        {selectedStaff.email}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium ${
                          selectedStaff.is_active
                            ? "bg-emerald-950/70 text-emerald-200 border border-emerald-400/40"
                            : "bg-red-950/70 text-red-200 border border-red-400/40"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {selectedStaff.is_active ? "Active" : "Paused"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#FAF6EC] border border-[#E8C778]/40 font-medium">
                        {meta.name}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                      <Briefcase className="w-3 h-3" /> Designation
                    </p>
                    <p className="font-semibold text-charcoal mt-1">{selectedStaff.job_title}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> Department
                    </p>
                    <p className="font-semibold text-charcoal mt-1">{meta.shortName}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Joined
                    </p>
                    <p className="font-semibold text-charcoal mt-1">
                      {fmtDate(selectedStaff.created_at)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Last Active
                    </p>
                    <p className="font-semibold text-charcoal mt-1">
                      {selectedStaff.last_seen_at
                        ? fmtDate(selectedStaff.last_seen_at)
                        : "Today"}
                    </p>
                  </div>
                </div>

                {/* Reporting & Direct Reports */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-charcoal flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-maroon" />
                    Reporting Structure
                  </h4>
                  {manager ? (
                    <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/80">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        Reports Directly To
                      </p>
                      <p className="font-semibold text-charcoal mt-0.5">
                        {manager.full_name} ·{" "}
                        <span className="text-maroon">{manager.job_title}</span> ({manager.email})
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/80">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        Leadership Level
                      </p>
                      <p className="font-semibold text-charcoal mt-0.5">
                        Executive Leadership · VIRSA GHAR
                      </p>
                    </div>
                  )}

                  {directReports.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                        Direct Reports ({directReports.length})
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {directReports.map((dr) => (
                          <button
                            key={dr.user_id}
                            type="button"
                            onClick={() => setSelectedStaff(dr)}
                            className="p-2.5 rounded-xl border border-neutral-200/80 text-left hover:border-maroon/50 transition-colors"
                          >
                            <p className="font-semibold text-charcoal truncate">{dr.full_name}</p>
                            <p className="text-[11px] text-maroon truncate">{dr.job_title}</p>
                            <p className="text-[10px] text-neutral-400 truncate">{dr.email}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {selectedStaff.notes && (
                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-neutral-200/80">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                      Role Focus &amp; Notes
                    </p>
                    <p className="text-charcoal mt-1 leading-relaxed">{selectedStaff.notes}</p>
                  </div>
                )}

                {/* Capabilities Scope */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-charcoal flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      Portal Access Scope
                    </h4>
                    <span className="text-[11px] text-neutral-400 tabular-nums">
                      {resolvedCaps.length}/{ALL_CAPABILITIES.length} enabled
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {resolvedCaps.map((cap) => (
                      <div
                        key={cap}
                        className="px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200/70 flex items-center justify-between gap-2"
                      >
                        <span className="text-charcoal font-medium truncate">
                          {CAPABILITY_LABELS[cap]?.label || cap}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                          Allowed
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {isExecutive && (
                  <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStaff(selectedStaff);
                        setEditStaffDept(selectedStaff.department);
                        setEditStaffTitle(selectedStaff.job_title);
                        setEditStaffPassword("");
                        setSelectedStaff(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
                    >
                      Edit Role &amp; Access
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function AdminActivityLogView() {
  const [logs, setLogs] = useState<StaffActivityLog[]>([]);

  useEffect(() => {
    fetch("/api/portal/logs", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d: { logs?: StaffActivityLog[] }) => setLogs(d.logs || []))
      .catch(() => setLogs([]));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          Security &amp; Audit Trail
        </p>
        <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">Activity Log</h1>
      </div>

      <div className={`${cardCls} p-6`}>
        {logs.length === 0 ? (
          <p className="text-xs text-neutral-500 text-center py-6">
            Activity events appear here as staff update orders, stock, settings, and messages.
          </p>
        ) : (
          <div className="divide-y divide-neutral-100">
            {logs.map((l) => (
              <div
                key={l.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-medium text-charcoal">
                    {l.actor_name} — <span className="text-maroon">{l.action}</span>
                  </p>
                  {(l.target || l.details) && (
                    <p className="text-[11px] text-neutral-500">
                      {l.target} {l.details ? `· ${l.details}` : ""}
                    </p>
                  )}
                </div>
                <span className="text-[11px] text-neutral-400 tabular-nums">
                  {l.created_at.slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
