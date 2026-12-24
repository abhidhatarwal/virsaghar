"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Instagram, Star } from "lucide-react";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import { Reveal } from "./ScrollMotion";
import type { Review } from "@/lib/types";

export function RecentlyViewedStrip() {
  const { recentlyViewed, settings } = useStore();
  if (recentlyViewed.length === 0) return null;

  const rv = settings.homepage_sections.recently_viewed;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 border-t border-charcoal/15">
      <div className="flex items-end justify-between gap-4 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-medium">
            {rv.eyebrow}
          </p>
          <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
            {rv.heading}
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-xs uppercase tracking-[0.18em] text-charcoal hover:text-maroon underline underline-offset-4"
        >
          {rv.cta_label}
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
        {recentlyViewed.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  const { settings } = useStore();
  const rev = settings.homepage_sections.reviews;

  if (reviews.length === 0) {
    return null;
  }

  return (
    <section className="bg-parchment border-t border-charcoal/15 py-9 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-charcoal/15">
          <div className="space-y-0.5">
            <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
              {rev.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
              {rev.heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-charcoal/75 sm:text-right max-w-md">
            {rev.note}
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
          {reviews.map((r) => (
            <article
              key={r.id}
              className="bg-ivory border border-charcoal/15 p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-1 text-gold-dark">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < r.rating ? "fill-gold text-gold" : "text-beige"
                      }`}
                    />
                  ))}
                </div>
                <p className="editorial-heading italic text-lg text-charcoal/95 leading-snug">
                  &ldquo;{r.review_text}&rdquo;
                </p>
                {r.photo_url && (
                  <img
                    src={r.photo_url}
                    alt={`Review photo by ${r.customer_name}`}
                    className="w-16 h-16 object-cover border border-charcoal/15"
                  />
                )}
              </div>
              <div className="pt-3 border-t border-charcoal/10 flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-charcoal">{r.customer_name}</p>
                  {r.product_name && (
                    <p className="text-charcoal/60">{r.product_name}</p>
                  )}
                </div>
                {r.is_verified_purchase && (
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-maroon font-medium">
                    <Check className="w-3 h-3" /> Verified Buyer
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Compact horizontal Instagram + Newsletter dispatch strip.
 */
export function NewsletterSection() {
  const { settings } = useStore();
  const nl = settings.homepage_sections.newsletter;
  const ig = settings.homepage_sections.instagram;

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatus({ ok: false, msg: data.error || "Subscription failed." });
      } else {
        setStatus({ ok: true, msg: data.message || "Subscribed!" });
        setEmail("");
      }
    } catch {
      setStatus({ ok: false, msg: "Unable to subscribe right now." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 bg-parchment/55 border-t border-charcoal/15">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        {/* Compact Instagram Follow Strip */}
        <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pb-4 lg:pb-0 border-b lg:border-b-0 lg:border-r border-charcoal/12 lg:pr-8">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold-dark font-semibold">
              {ig.eyebrow}
            </p>
            <p className="editorial-heading text-xl sm:text-2xl font-medium text-charcoal leading-tight">
              {ig.heading}
            </p>
          </div>
          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 bg-charcoal text-ivory hover:bg-maroon transition-colors text-[10px] uppercase tracking-[0.16em] font-medium"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>Follow</span>
          </a>
        </div>

        {/* Compact Inline Newsletter */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="sm:w-44 shrink-0">
              <p className="editorial-heading text-xl font-medium text-charcoal leading-none">
                {nl.heading}
              </p>
            </div>
            <div className="flex-1 flex border border-charcoal/25 bg-ivory focus-within:border-maroon transition-colors">
              <input
                type="email"
                required
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={nl.email_placeholder}
                className="flex-1 min-w-0 px-3 py-2 bg-transparent text-xs sm:text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 sm:px-5 py-2 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-[10px] sm:text-xs uppercase tracking-[0.18em] font-medium disabled:opacity-60 shrink-0"
              >
                {submitting ? "..." : nl.button_label}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-[11px] text-charcoal/70 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="accent-maroon"
              />
              <span className="line-clamp-1">{nl.consent_text}</span>
            </label>
            {status && (
              <p
                className={`text-[11px] font-medium ${
                  status.ok ? "text-maroon" : "text-maroon-dark"
                }`}
              >
                {status.msg}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
