"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "virsa_cookie_consent_v1";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      // ignore
    }
  }, []);

  if (!visible) return null;

  const decide = (choice: "essential" | "all") => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 bg-ivory border border-beige shadow-xl p-4 sm:p-5 space-y-3"
    >
      <p className="text-xs text-charcoal/85 leading-relaxed">
        VIRSA GHAR uses essential cookies for your shopping bag and account security, and optional
        analytics subject to your consent. See our{" "}
        <Link href="/privacy-policy" className="text-maroon underline">
          Privacy Policy
        </Link>
        .
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => decide("all")}
          className="px-4 py-2 bg-charcoal text-ivory text-[11px] uppercase tracking-[0.14em] hover:bg-maroon transition-colors"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => decide("essential")}
          className="px-4 py-2 border border-beige text-charcoal text-[11px] uppercase tracking-[0.14em] hover:border-charcoal transition-colors"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
