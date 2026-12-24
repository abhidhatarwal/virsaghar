"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Star } from "lucide-react";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import type { Review } from "@/lib/types";

export function RecentlyViewedStrip() {
  const { recentlyViewed } = useStore();
  if (recentlyViewed.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-charcoal/15">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-medium">
            Your Viewing Archive
          </p>
          <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Recently Viewed Pairs
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-xs uppercase tracking-[0.18em] text-charcoal hover:text-maroon underline underline-offset-4"
        >
          View All Juttis →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-7">
        {recentlyViewed.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  return (
    <section className="bg-parchment border-y border-charcoal/15 py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-end pb-12 border-b border-charcoal/15">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
              08 / Patron Ledger
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              Loved by Our Customers
            </h2>
          </div>
          <p className="lg:col-span-5 text-sm text-charcoal/75 leading-relaxed lg:text-right">
            Only authentic feedback from confirmed VIRSA GHAR orders appears here.
            We never invent testimonials or ratings.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="mt-10 grid md:grid-cols-12 gap-8 items-center bg-ivory border border-charcoal/15 p-8 sm:p-10">
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-charcoal/15 pb-6 md:pb-0 md:pr-8">
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-medium">
                Authenticity Pledge
              </p>
              <p className="editorial-heading text-2xl sm:text-3xl font-medium mt-1 text-charcoal">
                Verified Orders Only
              </p>
            </div>
            <div className="md:col-span-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <p className="text-sm text-charcoal/80 leading-relaxed max-w-xl">
                Customers can share reviews and photos directly from any product page or
                their order history once a purchase is completed.
              </p>
              <Link
                href="/shop"
                className="shrink-0 inline-block px-6 py-3 border border-charcoal text-xs uppercase tracking-[0.18em] text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors text-center"
              >
                Explore Collection
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-10">
            {reviews.map((r) => (
              <article
                key={r.id}
                className="bg-ivory border border-charcoal/15 p-6 sm:p-7 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3.5">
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
                  <p className="editorial-heading italic text-xl text-charcoal/95 leading-snug">
                    &ldquo;{r.review_text}&rdquo;
                  </p>
                  {r.photo_url && (
                    <img
                      src={r.photo_url}
                      alt={`Review photo by ${r.customer_name}`}
                      className="w-20 h-20 object-cover border border-charcoal/15"
                    />
                  )}
                  {r.admin_reply && (
                    <div className="bg-cream p-3 text-xs text-charcoal/80 border-l-2 border-maroon">
                      <span className="font-semibold">VIRSA GHAR: </span>
                      {r.admin_reply}
                    </div>
                  )}
                </div>
                <div className="pt-4 border-t border-charcoal/10 flex items-center justify-between text-xs">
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
        )}
      </div>
    </section>
  );
}

export function NewsletterSection() {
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
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-ivory border-t border-charcoal/15">
      <div className="max-w-5xl mx-auto grid md:grid-cols-12 gap-8 md:gap-12 items-center">
        <div className="md:col-span-6 space-y-3">
          <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
            The Virsa Dispatch
          </p>
          <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
            Stay Connected to Our Virsa
          </h2>
          <p className="text-sm sm:text-base text-charcoal/80 leading-relaxed max-w-md">
            Be the first to discover new collections, special launches and stories
            inspired by Punjab.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-6 space-y-4">
          <div className="flex flex-col sm:flex-row border border-charcoal/25 bg-ivory focus-within:border-maroon transition-colors">
            <input
              type="email"
              required
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 px-4 py-3.5 bg-transparent text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.2em] font-medium disabled:opacity-60"
            >
              {submitting ? "Subscribing..." : "Subscribe"}
            </button>
          </div>

          <label className="flex items-start gap-2.5 text-left text-xs text-charcoal/75 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-maroon"
            />
            <span>
              I agree to receive collection updates and brand stories from VIRSA GHAR
              in accordance with the Privacy Policy.
            </span>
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
    </section>
  );
}
