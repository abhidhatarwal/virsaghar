"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  MessageSquare,
  Network,
  Pin,
  Plus,
  Send,
  Shield,
  UserCheck,
  UserCog,
  X,
} from "lucide-react";
import { DEPARTMENT_CONFIG, DEPARTMENT_LIST } from "@/lib/departments";
import type {
  DepartmentKey,
  StaffActivityLog,
  StaffProfile,
  StaffTask,
  TeamMessage,
} from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

const CHANNELS = [
  { id: "all-team", label: "# All Team Announcements" },
  { id: "abhi-pod", label: "# Abhi Pod (Brand & Tech)" },
  { id: "bharat-pod", label: "# Bharat Pod (Dispatch & Finance)" },
  { id: "brand-marketing", label: "# Brand & Marketing" },
  { id: "tech-support", label: "# Tech & Support" },
  { id: "inventory-dispatch", label: "# Inventory & Dispatch" },
  { id: "finance-accounts", label: "# Finance & Accounts" },
];

type WorkspaceDept = Exclude<DepartmentKey, "executive">;

export function AdminTeamHub({
  user,
  mode,
  onStatusBanner,
}: {
  user: AuthUser;
  mode: "comms" | "team";
  onStatusBanner: (msg: string) => void;
}) {
  const isExecutive = user.role === "admin";
  const [commsSub, setCommsSub] = useState<"messages" | "tasks">("messages");
  const [teamSub, setTeamSub] = useState<"org" | "profiles" | "logs">("org");

  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [logs, setLogs] = useState<StaffActivityLog[]>([]);

  const [selectedChannel, setSelectedChannel] = useState("all-team");
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [msgPriority, setMsgPriority] = useState<"normal" | "urgent" | "handoff">("normal");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDept, setTaskDept] = useState<DepartmentKey>("inventory_dispatch");
  const [taskPriority, setTaskPriority] = useState<"low" | "normal" | "high">("normal");
  const [taskFilterDept, setTaskFilterDept] = useState<string>("all");

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffDept, setNewStaffDept] = useState<WorkspaceDept>("brand_marketing");
  const [newStaffTitle, setNewStaffTitle] = useState("");
  const [editingStaff, setEditingStaff] = useState<StaffProfile | null>(null);
  const [editStaffDept, setEditStaffDept] = useState<DepartmentKey>("brand_marketing");
  const [editStaffTitle, setEditStaffTitle] = useState("");
  const [editStaffPassword, setEditStaffPassword] = useState("");

  const loadData = useCallback(async () => {
    const [stRes, mRes, tRes, lRes] = await Promise.all([
      fetch("/api/portal/staff", { cache: "no-store" }),
      fetch("/api/portal/messages", { cache: "no-store" }),
      fetch("/api/portal/tasks", { cache: "no-store" }),
      fetch("/api/portal/logs", { cache: "no-store" }),
    ]);
    if (stRes.ok) {
      const d = (await stRes.json()) as { staff: StaffProfile[] };
      setStaff(d.staff || []);
    }
    if (mRes.ok) {
      const d = (await mRes.json()) as { messages: TeamMessage[] };
      setMessages(d.messages || []);
    }
    if (tRes.ok) {
      const d = (await tRes.json()) as { tasks: StaffTask[] };
      setTasks(d.tasks || []);
    }
    if (lRes.ok) {
      const d = (await lRes.json()) as { logs: StaffActivityLog[] };
      setLogs(d.logs || []);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/portal/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: selectedChannel,
          subject: msgSubject,
          body: msgBody,
          priority: msgPriority,
        }),
      });
      if (res.ok) {
        setMsgSubject("");
        setMsgBody("");
        setMsgPriority("normal");
        onStatusBanner("Message posted to internal channel.");
        void loadData();
      }
    } finally {
      setSendingMsg(false);
    }
  };

  const handleTogglePin = async (m: TeamMessage) => {
    const res = await fetch("/api/portal/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, is_pinned: !m.is_pinned }),
    });
    if (res.ok) void loadData();
  };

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
      void loadData();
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
    if (res.ok) void loadData();
  };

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
      onStatusBanner("Staff profile created and access provisioned.");
      void loadData();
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
      onStatusBanner(`Updated access for ${editingStaff.email}.`);
      void loadData();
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
      onStatusBanner(`${member.email} ${member.is_active ? "paused" : "reactivated"}.`);
      void loadData();
    }
  };

  const channelMessages = useMemo(
    () => messages.filter((m) => m.channel === selectedChannel),
    [messages, selectedChannel]
  );

  const abhiPodStaff = staff.filter(
    (s) => s.department === "brand_marketing" || s.department === "tech_support"
  );
  const bharatPodStaff = staff.filter(
    (s) => s.department === "inventory_dispatch" || s.department === "finance_accounts"
  );
  const execStaff = staff.filter((s) => s.department === "executive");

  if (mode === "comms") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
              Team Coordination
            </p>
            <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
              Messages &amp; Tasks
            </h1>
          </div>
          <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setCommsSub("messages")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                commsSub === "messages" ? "bg-charcoal text-ivory" : "text-neutral-600"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Internal Messages ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setCommsSub("tasks")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                commsSub === "tasks" ? "bg-charcoal text-ivory" : "text-neutral-600"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" /> Tasks &amp; Handoffs (
              {tasks.filter((t) => t.status !== "done").length})
            </button>
          </div>
        </div>

        {commsSub === "messages" ? (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className={`${cardCls} lg:col-span-4 p-3 space-y-1`}>
              {CHANNELS.map((ch) => {
                const count = messages.filter((m) => m.channel === ch.id).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannel(ch.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-left transition-colors ${
                      selectedChannel === ch.id
                        ? "bg-charcoal text-ivory"
                        : "text-neutral-600 hover:bg-[#FAF8F4]"
                    }`}
                  >
                    <span className="truncate">{ch.label}</span>
                    {count > 0 && (
                      <span className="text-[10px] tabular-nums opacity-75">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className={`${cardCls} lg:col-span-8 p-6 space-y-5`}>
              <form
                onSubmit={handleSendMessage}
                className="space-y-3 pb-5 border-b border-neutral-100"
              >
                <div className="flex flex-wrap gap-2">
                  <input
                    placeholder="Subject / Order # (optional)"
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    className={`${inputCls} flex-1 min-w-[180px]`}
                  />
                  <select
                    value={msgPriority}
                    onChange={(e) =>
                      setMsgPriority(e.target.value as "normal" | "urgent" | "handoff")
                    }
                    className="px-3 py-2 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs"
                  >
                    <option value="normal">Normal</option>
                    <option value="handoff">Department Handoff</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    required
                    placeholder={`Message ${
                      CHANNELS.find((c) => c.id === selectedChannel)?.label
                    }...`}
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark inline-flex items-center gap-1.5 self-end"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>

              {channelMessages.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-6">
                  No messages in this channel yet. Start the thread above.
                </p>
              ) : (
                <div className="space-y-3">
                  {channelMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                        m.priority === "urgent"
                          ? "bg-red-50/70 border-red-200"
                          : m.priority === "handoff"
                          ? "bg-amber-50/70 border-amber-200"
                          : "bg-[#FAF8F4] border-neutral-200/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-charcoal">{m.sender_name}</span>
                          <span className="text-[11px] text-neutral-500">
                            {DEPARTMENT_CONFIG[m.sender_department]?.shortName}
                          </span>
                          {m.priority !== "normal" && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px] uppercase font-semibold">
                              {m.priority}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleTogglePin(m)}
                            className={`p-1 rounded ${
                              m.is_pinned ? "text-maroon" : "text-neutral-400 hover:text-charcoal"
                            }`}
                            title={m.is_pinned ? "Unpin" : "Pin Notice"}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[10px] text-neutral-400 tabular-nums">
                            {m.created_at.slice(0, 16).replace("T", " ")}
                          </span>
                        </div>
                      </div>
                      {m.subject && <p className="font-semibold text-charcoal">{m.subject}</p>}
                      <p className="text-neutral-700 leading-relaxed whitespace-pre-wrap">
                        {m.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <form onSubmit={handleCreateTask} className={`${cardCls} p-6 space-y-3`}>
              <h2 className="text-sm font-semibold">Assign New Task / Handoff</h2>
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
        )}
      </div>
    );
  }

  // TEAM & ORG CHART MODE
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            Organisation &amp; Access Governance
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Team &amp; Org Chart
          </h1>
        </div>
        <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
          {[
            { id: "org", label: "Org Chart", icon: Network },
            { id: "profiles", label: `Profiles (${staff.length})`, icon: UserCog },
            { id: "logs", label: "Activity Log", icon: Shield },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTeamSub(item.id as "org" | "profiles" | "logs")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  teamSub === item.id ? "bg-charcoal text-ivory" : "text-neutral-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {teamSub === "org" && (
        <div className="space-y-6">
          <div className={`${cardCls} p-6 bg-gradient-to-br from-white to-[#FAF8F4]`}>
            <p className="text-[10px] uppercase tracking-[0.22em] text-maroon font-semibold text-center mb-4">
              Co-Founders · Executive Leadership
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                {
                  name: "Abhi",
                  email: "abhi@virsaghar.shop",
                  title: "Co-Founder — Brand, Tech & Growth",
                  depts: ["Brand and Marketing", "Tech and Support"],
                },
                {
                  name: "Bharat",
                  email: "bharat@virsaghar.shop",
                  title: "Co-Founder — Operations, Dispatch & Finance",
                  depts: ["Inventory and Dispatch", "Finance and Accounts"],
                },
              ].map((cf) => (
                <div
                  key={cf.email}
                  className="p-5 rounded-2xl bg-white border-2 border-maroon/25 space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="editorial-heading text-2xl font-semibold text-charcoal">
                        {cf.name}
                      </p>
                      <p className="text-xs text-neutral-500">{cf.email}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-maroon text-ivory text-[10px] uppercase tracking-wider font-medium">
                      Co-Founder
                    </span>
                  </div>
                  <p className="text-xs text-charcoal/80">{cf.title}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {cf.depts.map((dn) => (
                      <span
                        key={dn}
                        className="px-2 py-0.5 rounded bg-[#FAF8F4] border border-neutral-200 text-[11px] text-charcoal"
                      >
                        Leads: {dn}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 font-semibold px-1">
                Under Abhi (Growth &amp; Digital Pod)
              </p>
              {[DEPARTMENT_CONFIG.brand_marketing, DEPARTMENT_CONFIG.tech_support].map(
                (dept) => {
                  const members = abhiPodStaff.filter((s) => s.department === dept.key);
                  return (
                    <div key={dept.key} className={`${cardCls} p-5 space-y-3`}>
                      <div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium mb-1.5 ${dept.badgeCls}`}
                        >
                          {dept.shortName}
                        </span>
                        <h3 className="font-semibold text-sm text-charcoal">{dept.name}</h3>
                        <p className="text-xs text-neutral-500">{dept.email}</p>
                      </div>
                      <ul className="space-y-1 text-xs text-neutral-600 list-disc pl-4">
                        {dept.responsibilities.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-2">
                        {members.map((m) => (
                          <span
                            key={m.user_id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[11px]"
                          >
                            <UserCheck className="w-3 h-3 text-emerald-700" />
                            {m.full_name} ({m.email})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            <div className="space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 font-semibold px-1">
                Under Bharat (Operations &amp; Finance Pod)
              </p>
              {[DEPARTMENT_CONFIG.inventory_dispatch, DEPARTMENT_CONFIG.finance_accounts].map(
                (dept) => {
                  const members = bharatPodStaff.filter((s) => s.department === dept.key);
                  return (
                    <div key={dept.key} className={`${cardCls} p-5 space-y-3`}>
                      <div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium mb-1.5 ${dept.badgeCls}`}
                        >
                          {dept.shortName}
                        </span>
                        <h3 className="font-semibold text-sm text-charcoal">{dept.name}</h3>
                        <p className="text-xs text-neutral-500">{dept.email}</p>
                      </div>
                      <ul className="space-y-1 text-xs text-neutral-600 list-disc pl-4">
                        {dept.responsibilities.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-2">
                        {members.map((m) => (
                          <span
                            key={m.user_id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[11px]"
                          >
                            <UserCheck className="w-3 h-3 text-emerald-700" />
                            {m.full_name} ({m.email})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {teamSub === "profiles" && (
        <div className="space-y-4">
          {isExecutive && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddStaff((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Staff Profile</span>
              </button>
            </div>
          )}

          {showAddStaff && isExecutive && (
            <form
              onSubmit={handleCreateStaff}
              className={`${cardCls} p-6 space-y-4 border-maroon/30`}
            >
              <h2 className="text-sm font-semibold">Provision New Department Profile</h2>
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
                      {d.name} (Reports to {d.podLeader})
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Role Title"
                  value={newStaffTitle}
                  onChange={(e) => setNewStaffTitle(e.target.value)}
                  className={inputCls}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark"
                >
                  Create &amp; Grant Access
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
                  Edit Access: {editingStaff.full_name} ({editingStaff.email})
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
                  placeholder="Job Title"
                  value={editStaffTitle}
                  onChange={(e) => setEditStaffTitle(e.target.value)}
                  className={inputCls}
                />
                <input
                  type="password"
                  placeholder="New Password (optional)"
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

          <div className="grid md:grid-cols-2 gap-4">
            {[...execStaff, ...abhiPodStaff, ...bharatPodStaff].map((m) => {
              const meta = DEPARTMENT_CONFIG[m.department] || DEPARTMENT_CONFIG.executive;
              return (
                <div key={m.user_id} className={`${cardCls} p-5 space-y-3`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${meta.badgeCls}`}
                        >
                          {meta.shortName}
                        </span>
                        {!m.is_active && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px]">
                            Paused
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-base text-charcoal mt-1.5">
                        {m.full_name}
                      </h3>
                      <p className="text-xs text-neutral-500">{m.email}</p>
                      <p className="text-[11px] text-charcoal/80 mt-0.5">{m.job_title}</p>
                    </div>
                    {isExecutive && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStaff(m);
                            setEditStaffDept(m.department);
                            setEditStaffTitle(m.job_title);
                            setEditStaffPassword("");
                          }}
                          className="px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] hover:border-charcoal"
                        >
                          Edit
                        </button>
                        {m.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => void handleToggleStaffActive(m)}
                            className="px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] hover:border-maroon text-maroon"
                          >
                            {m.is_active ? "Pause" : "Enable"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500">
                    <span>
                      {m.reports_to_email
                        ? `Reports to ${m.reports_to_email}`
                        : "Co-Founder / Top Level"}
                    </span>
                    <span>
                      {m.last_seen_at ? `Active ${m.last_seen_at.slice(0, 10)}` : "Ready"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {teamSub === "logs" && (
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
                      {l.actor_name}{" "}
                      <span className="text-neutral-400 font-normal">({l.actor_email})</span> —{" "}
                      <span className="text-maroon">{l.action}</span>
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
      )}
    </div>
  );
}
