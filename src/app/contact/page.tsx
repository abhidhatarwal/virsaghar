"use client";

import React, { useState } from "react";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          orderNumber,
          subject,
          message,
        }),
      });
      const d = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: d.error || "Unable to send enquiry." });
      } else {
        setStatus({ ok: true, text: d.message || "Enquiry submitted!" });
        setName("");
        setEmail("");
        setPhone("");
        setOrderNumber("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setStatus({ ok: false, text: "Network error. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWa = settings.whatsapp_number.replace(/[^\d]/g, "");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-10 border-b border-beige space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Customer Care
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Contact VIRSA GHAR
        </h1>
        <p className="text-sm text-charcoal/75 max-w-xl">
          Questions about sizing, orders, exchanges, or custom requests? Write to us below or
          connect via WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-cream border border-beige p-6 sm:p-8 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                Order Number (Optional)
              </label>
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. VG-2026-1001"
                className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-[0.14em] block pb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-[0.14em] block pb-1">
              Message *
            </label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
            />
          </div>

          {status && (
            <p
              className={`text-xs font-medium ${
                status.ok ? "text-maroon" : "text-maroon-dark"
              }`}
            >
              {status.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3.5 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em]"
          >
            {submitting ? "Sending..." : "Submit Enquiry"}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-cream border border-beige p-6 sm:p-8 space-y-5">
            <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-3">
              Direct Channels
            </h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-maroon mt-1" />
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-charcoal/65">
                    Support Email
                  </p>
                  <a href={`mailto:${settings.support_email}`} className="hover:text-maroon">
                    {settings.support_email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-maroon mt-1" />
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-charcoal/65">
                    WhatsApp Assistance
                  </p>
                  <a
                    href={`https://wa.me/${cleanWa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-maroon"
                  >
                    {settings.whatsapp_number}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Instagram className="w-4 h-4 text-maroon mt-1" />
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-charcoal/65">
                    Instagram
                  </p>
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-maroon"
                  >
                    @virsaghar
                  </a>
                </div>
              </div>
              {settings.show_business_address && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-maroon mt-1" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-charcoal/65">
                      Origin & Studio
                    </p>
                    <p className="text-charcoal/85">{settings.business_address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
