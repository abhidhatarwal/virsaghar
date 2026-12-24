"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Send } from "lucide-react";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

interface SentEmailRow {
  id: string;
  sender_name: string;
  sender_email: string;
  recipient_email: string;
  recipient_type: string;
  subject: string;
  body: string;
  status: string;
  detail: string;
  created_at: string;
}

interface SenderOption {
  email: string;
  label: string;
  displayName: string;
  group: string;
}

const EMAIL_PRESETS = [
  {
    label: "Blank Custom Email",
    subject: "",
    message: "",
  },
  {
    label: "Order / Sizing Follow-Up",
    subject: "VIRSA GHAR — Quick update on your Jutti order",
    message:
      "Sat Sri Akal,\n\nThank you for shopping with VIRSA GHAR. We wanted to reach out with an update regarding your pair and ensure your sizing and delivery experience are seamless.\n\nWarm regards,\nVIRSA GHAR Team",
  },
  {
    label: "Festival Collection Invite",
    subject: "New Arrivals from VIRSA GHAR — Crafted for the Season",
    message:
      "Sat Sri Akal,\n\nExplore our newly curated Phulkari and Zari juttis at www.virsaghar.shop. Let us know if you would like styling or sizing assistance.\n\nWarm regards,\nVIRSA GHAR",
  },
];

export function AdminEmailsView({
  onStatusBanner,
}: {
  onStatusBanner: (msg: string) => void;
}) {
  const [emails, setEmails] = useState<SentEmailRow[]>([]);
  const [senderOptions, setSenderOptions] = useState<SenderOption[]>([]);
  const [fromEmail, setFromEmail] = useState("");
  const [teamRecipients, setTeamRecipients] = useState<
    { name: string; email: string; title: string }[]
  >([]);
  const [customerRecipients, setCustomerRecipients] = useState<
    { name: string; email: string }[]
  >([]);

  const [recipientType, setRecipientType] = useState<"custom" | "customer" | "team">("custom");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const loadEmails = useCallback(async () => {
    const res = await fetch("/api/admin/emails", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as {
        emails: SentEmailRow[];
        senderOptions?: SenderOption[];
        defaultSenderEmail?: string;
        teamRecipients: { name: string; email: string; title: string }[];
        customerRecipients: { name: string; email: string }[];
      };
      setEmails(d.emails || []);
      setSenderOptions(d.senderOptions || []);
      setFromEmail((prev) => prev || d.defaultSenderEmail || d.senderOptions?.[0]?.email || "");
      setTeamRecipients(d.teamRecipients || []);
      setCustomerRecipients(d.customerRecipients || []);
    }
  }, []);

  useEffect(() => {
    void loadEmails();
  }, [loadEmails]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromEmail,
          to,
          subject,
          message,
          recipientType,
        }),
      });
      const d = (await res.json()) as {
        ok?: boolean;
        status?: string;
        detail?: string;
        error?: string;
      };
      if (res.ok && d.ok) {
        onStatusBanner(`Email dispatched from ${fromEmail || "VIRSA GHAR"} to ${to}.`);
        setTo("");
        setSubject("");
        setMessage("");
      } else {
        onStatusBanner(d.error || d.detail || `Email status: ${d.status || "failed"}`);
      }
      void loadEmails();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            Outbound Mail via Resend
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Send Email
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadEmails()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Email Composer */}
        <form onSubmit={handleSend} className={`${cardCls} lg:col-span-5 p-6 space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Mail className="w-4 h-4 text-maroon" />
              Compose Email
            </h2>
            {fromEmail && (
              <span className="text-[10px] text-maroon font-medium truncate max-w-[180px]">
                {fromEmail}
              </span>
            )}
          </div>

          {/* Sender Address Picker */}
          {senderOptions.length > 0 && (
            <label className="block">
              <span className="block pb-1 text-[11px] font-medium text-neutral-600">
                Send From
              </span>
              <select
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className={inputCls}
              >
                {Array.from(new Set(senderOptions.map((o) => o.group))).map((grp) => (
                  <optgroup key={grp} label={grp}>
                    {senderOptions
                      .filter((o) => o.group === grp)
                      .map((o) => (
                        <option key={o.email} value={o.email}>
                          {o.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}

          {/* Recipient Type Switcher */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F4] p-1 rounded-xl border border-neutral-200 text-xs">
            {(
              [
                ["custom", "Anyone"],
                ["customer", "Customer"],
                ["team", "Team"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setRecipientType(val);
                  setTo("");
                }}
                className={`py-1.5 rounded-lg font-medium transition-colors ${
                  recipientType === val
                    ? "bg-charcoal text-ivory"
                    : "text-neutral-600 hover:text-charcoal"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {recipientType === "customer" && customerRecipients.length > 0 && (
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={inputCls}
            >
              <option value="">Select Registered Customer...</option>
              {customerRecipients.map((c) => (
                <option key={c.email} value={c.email}>
                  {c.name} ({c.email})
                </option>
              ))}
            </select>
          )}

          {recipientType === "team" && teamRecipients.length > 0 && (
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={inputCls}
            >
              <option value="">Select Team Member...</option>
              {teamRecipients.map((m) => (
                <option key={m.email} value={m.email}>
                  {m.name} — {m.title} ({m.email})
                </option>
              ))}
            </select>
          )}

          <input
            type="email"
            required
            placeholder="Recipient email address..."
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputCls}
          />

          <select
            onChange={(e) => {
              const p = EMAIL_PRESETS[Number(e.target.value)];
              if (p) {
                setSubject(p.subject);
                setMessage(p.message);
              }
            }}
            className={inputCls}
            defaultValue="0"
          >
            {EMAIL_PRESETS.map((p, idx) => (
              <option key={p.label} value={idx}>
                Template: {p.label}
              </option>
            ))}
          </select>

          <input
            required
            placeholder="Email Subject *"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputCls}
          />

          <textarea
            rows={7}
            required
            placeholder="Write your message (sent with VIRSA GHAR branded header & footer)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={inputCls}
          />

          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 rounded-xl bg-maroon text-ivory hover:bg-maroon-dark text-xs uppercase tracking-[0.16em] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Sending..." : "Send Email"}</span>
          </button>
        </form>

        {/* Sent Emails Log */}
        <div className={`${cardCls} lg:col-span-7 p-6 space-y-4`}>
          <h2 className="text-sm font-semibold">Sent Emails ({emails.length})</h2>
          {emails.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              Emails sent to customers, staff, or external contacts appear here with delivery status.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {emails.map((em) => (
                <div key={em.id} className="py-3.5 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-charcoal">{em.subject}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        em.status === "sent"
                          ? "bg-emerald-50 text-emerald-700"
                          : em.status === "skipped_test_domain"
                          ? "bg-neutral-100 text-neutral-600"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {em.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    From: <strong className="text-maroon">{em.sender_email}</strong> · To:{" "}
                    <strong className="text-charcoal">{em.recipient_email}</strong> · By{" "}
                    {em.sender_name} · {em.created_at.slice(0, 16).replace("T", " ")}
                  </p>
                  <p className="text-neutral-600 line-clamp-2">{em.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
