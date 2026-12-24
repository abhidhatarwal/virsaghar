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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-charcoal/15">
      <div className="flex items-end justify-between gap-4 pb-6">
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
    return (
      <section className="bg-parchment/70 border-t border-charcoal/12 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-maroon font-semibold">
              {rev.heading}
            </p>
            <p className="text-xs sm:text-sm text-charcoal/80 pt-0.5">
              {rev.empty_body}
            </p>
          </div>
          <Link
            href="/shop"
            className="shrink-0 inline-block px-5 py-2 border border-charcoal text-[11px] uppercase tracking-[0.18em] text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors text-center"
          >
            {rev.empty_cta_label}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-parchment border-y border-charcoal/15 py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-charcoal/15">
          <div className="space-y-1">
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-7">
          {reviews.map((r) => (
            <article
              key={r.id}
              className="bg-ivory border border-charcoal/15 p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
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
 * Compact combined Instagram Follow Us + Newsletter dispatch band.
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
    <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-ivory border-t border-charcoal/15">
      <Reveal className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Merged Instagram Follow Block */}
        <div className="lg:col-span-5 lg:border-r lg:border-charcoal/12 lg:pr-8 space-y-2.5">
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
            {ig.eyebrow}
          </p>
          <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
            {ig.heading}
          </h2>
          <p className="text-xs sm:text-sm text-charcoal/75 leading-relaxed">
            {ig.subtitle}
          </p>
          <div className="pt-1">
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-charcoal text-ivory hover:bg-maroon transition-colors text-[11px] uppercase tracking-[0.18em] font-medium"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>{ig.cta_label}</span>
            </a>
          </div>
        </div>

        {/* Newsletter Subscription */}
        <div className="lg:col-span-7 space-y-3">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
              {nl.eyebrow}
            </p>
            <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
              {nl.heading}
            </h2>
            <p className="text-xs sm:text-sm text-charcoal/75">
              {nl.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row border border-charcoal/25 bg-ivory focus-within:border-maroon transition-colors">
              <input
                type="email"
                required
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={nl.email_placeholder}
                className="flex-1 px-4 py-3 bg-transparent text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em] font-medium disabled:opacity-60"
              >
                {submitting ? "Subscribing..." : nl.button_label}
              </button>
            </div>

            <label className="flex items-start gap-2 text-left text-xs text-charcoal/75 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-maroon"
              />
              <span>{nl.consent_text}</span>
            </label>

            {status && (
              <p
                className={`text-xs font-medium ${
                  status.ok ? "text-maroon" : "text-maroon-dark"
                }`}
              >
                {status.msg}
              </p>
            )}
          </form>
        </div>
      </Reveal>
    </section>
  );
}
