"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Hash,
  MessageSquare,
  Pin,
  Search,
  Send,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { DEPARTMENT_CONFIG } from "@/lib/departments";
import type { StaffProfile, TeamMessage } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";

const CHANNELS = [
  { id: "all-team", label: "General (All Team)" },
  { id: "executive", label: "Executive (CEO & COO)" },
  { id: "abhi-pod", label: "Abhi Pod" },
  { id: "bharat-pod", label: "Bharat Pod" },
  { id: "brand-marketing", label: "Brand & Marketing" },
  { id: "tech-support", label: "Tech & Support" },
  { id: "inventory-dispatch", label: "Inventory & Dispatch" },
  { id: "finance-accounts", label: "Finance & Accounts" },
];

function makeDmChannelId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `dm:${first}:${second}`;
}

export function AdminMessagesView({
  user,
  onStatusBanner,
}: {
  user: AuthUser;
  onStatusBanner: (msg: string) => void;
}) {
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [selectedChannel, setSelectedChannel] = useState("all-team");
  const [activePeer, setActivePeer] = useState<StaffProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<"normal" | "urgent" | "handoff">("normal");
  const [sending, setSending] = useState(false);

  const loadChat = useCallback(async () => {
    const [sRes, mRes] = await Promise.all([
      fetch("/api/portal/staff", { cache: "no-store" }),
      fetch("/api/portal/messages", { cache: "no-store" }),
    ]);
    if (sRes.ok) {
      const sd = (await sRes.json()) as { staff: StaffProfile[] };
      setStaff(sd.staff || []);
    }
    if (mRes.ok) {
      const md = (await mRes.json()) as { messages: TeamMessage[] };
      setMessages(md.messages || []);
    }
  }, []);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  const handleSelectChannel = (chId: string) => {
    setActivePeer(null);
    setSelectedChannel(chId);
  };

  const handleSelectDm = (member: StaffProfile) => {
    setActivePeer(member);
    setSelectedChannel(makeDmChannelId(user.id, member.user_id));
  };

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages
      .filter((m) => m.channel === selectedChannel)
      .filter((m) => {
        if (!q) return true;
        return (
          m.body.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.sender_name.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [messages, selectedChannel, searchQuery]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/portal/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: selectedChannel,
          recipient_email: activePeer?.email || "",
          subject,
          body,
          priority,
        }),
      });
      if (res.ok) {
        setSubject("");
        setBody("");
        setPriority("normal");
        void loadChat();
      }
    } finally {
      setSending(false);
    }
  };

  const handlePin = async (m: TeamMessage) => {
    const res = await fetch("/api/portal/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, is_pinned: !m.is_pinned }),
    });
    if (res.ok) void loadChat();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/portal/messages?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      onStatusBanner("Message deleted.");
      void loadChat();
    }
  };

  const teamPeers = staff.filter((s) => s.user_id !== user.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            Internal Communication
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Team Chat
          </h1>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search current thread..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs focus:border-maroon focus:outline-none"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Channels & Direct Messages Rail */}
        <div className={`${cardCls} lg:col-span-4 p-3.5 space-y-5`}>
          <div>
            <p className="px-2.5 pb-1.5 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
              Channels
            </p>
            <div className="space-y-0.5">
              {CHANNELS.map((ch) => {
                const count = messages.filter((m) => m.channel === ch.id).length;
                const active = !activePeer && selectedChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChannel(ch.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                      active
                        ? "bg-charcoal text-ivory"
                        : "text-neutral-600 hover:bg-[#FAF8F4] hover:text-charcoal"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Hash className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{ch.label}</span>
                    </span>
                    {count > 0 && (
                      <span className="text-[10px] tabular-nums opacity-75">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100">
            <p className="px-2.5 pb-1.5 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
              Direct Messages
            </p>
            <div className="space-y-0.5">
              {teamPeers.map((member) => {
                const dmId = makeDmChannelId(user.id, member.user_id);
                const count = messages.filter((m) => m.channel === dmId).length;
                const active = selectedChannel === dmId;
                return (
                  <button
                    key={member.user_id}
                    type="button"
                    onClick={() => handleSelectDm(member)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors ${
                      active
                        ? "bg-maroon text-ivory"
                        : "text-neutral-700 hover:bg-[#FAF8F4]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0 text-left">
                      <UserIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="truncate">
                        <strong className="font-medium">{member.full_name}</strong>{" "}
                        <span className={`text-[10px] ${active ? "text-ivory/80" : "text-neutral-400"}`}>
                          · {member.job_title}
                        </span>
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="text-[10px] tabular-nums opacity-75 shrink-0">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Conversation Thread */}
        <div className={`${cardCls} lg:col-span-8 flex flex-col min-h-[540px]`}>
          <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-maroon" />
              <h2 className="text-sm font-semibold text-charcoal">
                {activePeer
                  ? `${activePeer.full_name} (${activePeer.job_title})`
                  : `# ${CHANNELS.find((c) => c.id === selectedChannel)?.label || selectedChannel}`}
              </h2>
            </div>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              {visibleMessages.length} message(s)
            </span>
          </div>

          <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-1">
                <p className="text-sm font-medium text-charcoal">No messages yet</p>
                <p className="text-xs text-neutral-400">
                  Start the conversation below.
                </p>
              </div>
            ) : (
              visibleMessages.map((m) => {
                const isOwn = m.sender_user_id === user.id;
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      m.priority === "urgent"
                        ? "bg-red-50/70 border-red-200"
                        : m.priority === "handoff"
                        ? "bg-amber-50/70 border-amber-200"
                        : isOwn
                        ? "bg-[#FAF8F4] border-neutral-200"
                        : "bg-white border-neutral-200/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-charcoal">{m.sender_name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                          {DEPARTMENT_CONFIG[m.sender_department]?.shortName || "Executive"}
                        </span>
                        {m.priority !== "normal" && (
                          <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px] uppercase font-semibold text-maroon">
                            {m.priority}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handlePin(m)}
                          className={`p-1 rounded ${
                            m.is_pinned ? "text-maroon" : "text-neutral-400 hover:text-charcoal"
                          }`}
                          title={m.is_pinned ? "Unpin" : "Pin Notice"}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        {(isOwn || user.role === "admin") && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(m.id)}
                            className="p-1 rounded text-neutral-400 hover:text-maroon"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="text-[10px] text-neutral-400 tabular-nums">
                          {m.created_at.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                    </div>
                    {m.subject && <p className="font-semibold text-charcoal">{m.subject}</p>}
                    <p className="text-neutral-700 leading-relaxed whitespace-pre-wrap">{m.body}</p>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="p-4 border-t border-neutral-100 bg-[#FAF8F4]/70 rounded-b-2xl space-y-2.5"
          >
            <div className="flex flex-wrap gap-2">
              <input
                placeholder="Topic / Order # (optional)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs focus:border-maroon focus:outline-none"
              />
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as "normal" | "urgent" | "handoff")
                }
                className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="handoff">Handoff</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="flex gap-2">
              <textarea
                rows={2}
                required
                placeholder="Write a message (Enter to send, Shift+Enter for new line)..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs focus:border-maroon focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-2 rounded-xl bg-charcoal text-ivory hover:bg-maroon text-xs font-medium inline-flex items-center gap-1.5 self-end transition-colors disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
