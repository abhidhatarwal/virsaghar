"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Hash,
  Pin,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { StaffProfile, TeamMessage } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const CHANNELS = [
  { id: "all-team", label: "general", desc: "Company-wide announcements & updates" },
  { id: "executive", label: "leadership", desc: "CEO & COO coordination" },
  { id: "abhi-pod", label: "abhi-pod", desc: "Brand, Marketing, Tech & Support" },
  { id: "bharat-pod", label: "bharat-pod", desc: "Inventory, Dispatch & Finance" },
  { id: "brand-marketing", label: "brand-marketing", desc: "Campaigns, shoots & storefront" },
  { id: "tech-support", label: "tech-support", desc: "Customer care, reviews & web" },
  { id: "inventory-dispatch", label: "inventory-dispatch", desc: "Packing, courier & stock" },
  { id: "finance-accounts", label: "finance-accounts", desc: "Settlements, refunds & GST" },
];

function makeDmChannelId(uidA: string, uidB: string): string {
  const [first, second] = [uidA, uidB].sort();
  return `dm:${first}:${second}`;
}

function formatChatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso.slice(11, 16);
  }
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
  const [railFilter, setRailFilter] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const [body, setBody] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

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
    const timer = setInterval(() => {
      void loadChat();
    }, 8000);
    return () => clearInterval(timer);
  }, [loadChat]);

  const channelMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages
      .filter((m) => m.channel === selectedChannel)
      .filter((m) => (showPinnedOnly ? m.is_pinned : true))
      .filter((m) => {
        if (!q) return true;
        return (
          m.body.toLowerCase().includes(q) ||
          m.sender_name.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [messages, selectedChannel, searchQuery, showPinnedOnly]);

  const pinnedCount = useMemo(
    () => messages.filter((m) => m.channel === selectedChannel && m.is_pinned).length,
    [messages, selectedChannel]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedChannel, channelMessages.length]);

  const handleSelectChannel = (chId: string) => {
    setActivePeer(null);
    setShowPinnedOnly(false);
    setSelectedChannel(chId);
  };

  const handleSelectDm = (member: StaffProfile) => {
    setActivePeer(member);
    setShowPinnedOnly(false);
    setSelectedChannel(makeDmChannelId(user.id, member.user_id));
  };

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
          subject: "",
          body: body.trim(),
          priority: isUrgent ? "urgent" : "normal",
        }),
      });
      if (res.ok) {
        setBody("");
        setIsUrgent(false);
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
      onStatusBanner("Message removed.");
      void loadChat();
    }
  };

  const qRail = railFilter.trim().toLowerCase();
  const filteredChannels = CHANNELS.filter(
    (c) => !qRail || c.label.includes(qRail) || c.desc.toLowerCase().includes(qRail)
  );
  const teamPeers = staff
    .filter((s) => s.user_id !== user.id)
    .filter(
      (s) =>
        !qRail ||
        s.full_name.toLowerCase().includes(qRail) ||
        s.job_title.toLowerCase().includes(qRail)
    );

  const activeChannelMeta = CHANNELS.find((c) => c.id === selectedChannel);

  return (
    <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_3px_rgba(24,24,27,0.04)] overflow-hidden grid lg:grid-cols-12 min-h-[600px] lg:h-[calc(100vh-140px)]">
      {/* Left Channels & People Rail */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#FAF8F4] border-b lg:border-b-0 lg:border-r border-neutral-200/80 flex flex-col">
        <div className="p-3.5 border-b border-neutral-200/70">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Jump to channel or person..."
              value={railFilter}
              onChange={(e) => setRailFilter(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:border-maroon focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          {/* Channels */}
          <div className="space-y-0.5">
            <p className="px-2 pb-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
              Channels
            </p>
            {filteredChannels.map((ch) => {
              const active = !activePeer && selectedChannel === ch.id;
              const count = messages.filter((m) => m.channel === ch.id).length;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChannel(ch.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors ${
                    active
                      ? "bg-charcoal text-ivory font-medium"
                      : "text-neutral-600 hover:bg-white hover:text-charcoal"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Hash className="w-3.5 h-3.5 shrink-0 opacity-65" />
                    <span className="truncate">{ch.label}</span>
                  </span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${
                        active ? "bg-white/15 text-ivory" : "text-neutral-400"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Direct Messages */}
          <div className="space-y-1">
            <p className="px-2 pb-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
              Direct Messages
            </p>
            {teamPeers.map((member) => {
              const dmId = makeDmChannelId(user.id, member.user_id);
              const active = selectedChannel === dmId;
              const count = messages.filter((m) => m.channel === dmId).length;
              return (
                <button
                  key={member.user_id}
                  type="button"
                  onClick={() => handleSelectDm(member)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors ${
                    active
                      ? "bg-maroon text-ivory"
                      : "text-charcoal hover:bg-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                        active ? "bg-white/20 text-ivory" : "bg-maroon/10 text-maroon"
                      }`}
                    >
                      {member.full_name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-xs font-medium truncate">
                        {member.full_name}
                      </span>
                      <span
                        className={`block text-[10px] truncate ${
                          active ? "text-ivory/80" : "text-neutral-400"
                        }`}
                      >
                        {member.job_title}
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
      </aside>

      {/* Right Active Conversation */}
      <section className="lg:col-span-8 xl:col-span-9 flex flex-col bg-white min-h-[460px]">
        {/* Clean Header */}
        <header className="px-5 py-3.5 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {activePeer ? (
              <>
                <span className="w-8 h-8 rounded-xl bg-maroon text-ivory flex items-center justify-center text-xs font-semibold shrink-0">
                  {activePeer.full_name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h1 className="text-sm font-semibold text-charcoal truncate">
                    {activePeer.full_name}
                  </h1>
                  <p className="text-[11px] text-neutral-500 truncate">{activePeer.job_title}</p>
                </div>
              </>
            ) : (
              <div>
                <h1 className="text-sm font-semibold text-charcoal flex items-center gap-1.5">
                  <Hash className="w-4 h-4 text-maroon" />
                  <span>{activeChannelMeta?.label || selectedChannel}</span>
                </h1>
                {activeChannelMeta && (
                  <p className="text-[11px] text-neutral-500">{activeChannelMeta.desc}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {pinnedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowPinnedOnly((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
                  showPinnedOnly
                    ? "bg-maroon text-ivory border-maroon"
                    : "bg-[#FAF8F4] border-neutral-200 text-neutral-600 hover:border-charcoal"
                }`}
              >
                <Pin className="w-3 h-3" />
                <span>Pinned ({pinnedCount})</span>
              </button>
            )}

            {searchOpen ? (
              <div className="flex items-center gap-1 bg-[#FAF8F4] border border-neutral-200 rounded-lg px-2 py-1">
                <Search className="w-3 h-3 text-neutral-400" />
                <input
                  autoFocus
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-xs focus:outline-none w-28 sm:w-36"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="text-neutral-400 hover:text-charcoal"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="p-2 rounded-lg border border-neutral-200 text-neutral-500 hover:text-charcoal hover:border-charcoal transition-colors"
                title="Search messages"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Message Stream */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1.5">
          {channelMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-14 space-y-1.5">
              <p className="text-sm font-medium text-charcoal">
                {activePeer
                  ? `Start a conversation with ${activePeer.full_name}`
                  : `Welcome to #${activeChannelMeta?.label || selectedChannel}`}
              </p>
              <p className="text-xs text-neutral-400">
                Send a message below to coordinate with the team.
              </p>
            </div>
          ) : (
            channelMessages.map((m, idx) => {
              const prev = idx > 0 ? channelMessages[idx - 1] : null;
              const isGrouped =
                prev &&
                prev.sender_user_id === m.sender_user_id &&
                Math.abs(Date.parse(m.created_at) - Date.parse(prev.created_at)) < 5 * 60_000;
              const isOwn = m.sender_user_id === user.id;

              return (
                <div
                  key={m.id}
                  className={`group relative rounded-xl px-3 py-2 transition-colors hover:bg-[#FAF8F4]/90 ${
                    isGrouped ? "mt-0.5" : "mt-3"
                  } ${m.priority === "urgent" ? "border-l-2 border-maroon bg-red-50/40" : ""}`}
                >
                  {!isGrouped && (
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-charcoal">
                        {m.sender_name}
                      </span>
                      <span className="text-[10px] text-neutral-400 tabular-nums">
                        {formatChatTime(m.created_at)}
                      </span>
                      {m.priority === "urgent" && (
                        <span className="px-1.5 py-0.5 rounded bg-maroon text-ivory text-[9px] uppercase tracking-wider font-semibold">
                          Urgent
                        </span>
                      )}
                      {m.is_pinned && (
                        <Pin className="w-3 h-3 text-maroon inline" />
                      )}
                    </div>
                  )}

                  {m.subject && (
                    <p className="text-xs font-semibold text-charcoal mb-0.5">{m.subject}</p>
                  )}

                  <p className="text-[13px] text-neutral-800 leading-relaxed whitespace-pre-wrap pr-14">
                    {m.body}
                  </p>

                  {/* Hover Action Bar */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 top-1.5 flex items-center gap-1 bg-white border border-neutral-200 rounded-lg px-1 py-0.5 shadow-xs">
                    <button
                      type="button"
                      onClick={() => void handlePin(m)}
                      className={`p-1 rounded ${
                        m.is_pinned ? "text-maroon" : "text-neutral-400 hover:text-charcoal"
                      }`}
                      title={m.is_pinned ? "Unpin" : "Pin"}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    {(isOwn || user.role === "admin") && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(m.id)}
                        className="p-1 rounded text-neutral-400 hover:text-maroon"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Minimal Single-Bar Composer */}
        <form onSubmit={handleSend} className="p-4 border-t border-neutral-100 bg-[#FAF8F4]/60">
          <div className="flex items-end gap-2 bg-white border border-neutral-200 rounded-2xl p-2 focus-within:border-maroon transition-colors">
            <button
              type="button"
              onClick={() => setIsUrgent((u) => !u)}
              title="Mark as Urgent"
              className={`p-2 rounded-xl transition-colors shrink-0 ${
                isUrgent
                  ? "bg-maroon text-ivory"
                  : "text-neutral-400 hover:text-charcoal hover:bg-neutral-100"
              }`}
            >
              <AlertCircle className="w-4 h-4" />
            </button>
            <textarea
              rows={1}
              required
              placeholder={
                activePeer
                  ? `Message ${activePeer.full_name}...`
                  : `Message #${activeChannelMeta?.label || selectedChannel}...`
              }
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              className="flex-1 bg-transparent py-2 px-1 text-xs text-charcoal placeholder:text-neutral-400 focus:outline-none resize-none max-h-32"
            />
            <button
              type="submit"
              disabled={sending || !body.trim()}
              className="px-4 py-2 rounded-xl bg-charcoal text-ivory hover:bg-maroon text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
