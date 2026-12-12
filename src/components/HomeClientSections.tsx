"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Sparkles, Star } from "lucide-react";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";
import type { Review } from "@/lib/types";

export function RecentlyViewedStrip() {
  const { recentlyViewed } = useStore();
  if (recentlyViewed.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-beige">
      <div className="flex items-end justify-between gap-4 pb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">
            Continue Exploring
          </p>
          <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Recently Viewed Pairs
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-xs uppercase tracking-[0.16em] text-charcoal hover:text-maroon underline underline-offset-4"
        >
          Shop All
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
        {recentlyViewed.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  return (
    <section className="bg-golden-ribbon border-y border-gold/35 py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 pb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
            Verified Community
          </p>
          <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
            Loved by Our Customers
          </h2>
          <p className="text-sm text-charcoal/80">
            Every review displayed here comes strictly from a verified VIRSA GHAR order.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="max-w-xl mx-auto bg-ivory/90 border border-gold/40 shadow-sm p-8 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gold-light to-gold mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-maroon" />
            </div>
            <p className="editorial-heading text-2xl">
              Authentic Verified Reviews Only
            </p>
            <p className="text-sm text-charcoal/75 leading-relaxed">
              We never publish fabricated testimonials. Verified customers can share their
              experience and photos directly from any product page or their account after
              purchasing.
            </p>
            <Link
              href="/shop"
              className="inline-block pt-1 text-xs uppercase tracking-[0.18em] text-maroon underline underline-offset-4"
            >
              Explore Our Juttis →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="bg-ivory border border-beige p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-gold-dark">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < r.rating ? "fill-gold text-gold" : "text-beige"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-charcoal/90 leading-relaxed">
                    &ldquo;{r.review_text}&rdquo;
                  </p>
                  {r.photo_url && (
                    <img
                      src={r.photo_url}
                      alt={`Review photo by ${r.customer_name}`}
                      className="w-20 h-20 object-cover border border-beige"
                    />
                  )}
                  {r.admin_reply && (
                    <div className="bg-cream p-3 text-xs text-charcoal/80 border-l-2 border-maroon">
                      <span className="font-semibold">VIRSA GHAR: </span>
                      {r.admin_reply}
                    </div>
                  )}
                </div>
                <div className="pt-3 border-t border-beige flex items-center justify-between text-xs">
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
              </div>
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
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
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
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-sunlit-gold border-t border-gold/30">
      <div className="max-w-2xl mx-auto text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.22em] text-maroon font-semibold">
          The Virsa Letter
        </p>
        <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
          Stay Connected to Our Virsa
        </h2>
        <p className="text-sm sm:text-base text-charcoal/80 leading-relaxed">
          Be the first to discover new collections, special launches and stories inspired by Punjab.
        </p>

        <form onSubmit={handleSubmit} className="pt-2 space-y-4 max-w-lg mx-auto">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3.5 bg-ivory border border-gold/50 text-sm text-charcoal placeholder:text-charcoal/50 focus:outline-none focus:border-maroon"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em] font-medium disabled:opacity-60 shadow-sm"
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
              I agree to receive collection updates and brand stories from VIRSA GHAR in
              accordance with the Privacy Policy.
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
