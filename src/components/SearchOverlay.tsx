"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useStore } from "./StoreProvider";
import type { ProductWithDetails } from "@/lib/types";

const POPULAR_SEARCHES = [
  "Phulkari Jutti",
  "Wedding Jutti",
  "Maroon Jutti",
  "Embroidered Jutti",
];

export function SearchOverlay() {
  const { isSearchOpen, setSearchOpen, recentSearches, addSearchTerm } = useStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductWithDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?q=${encodeURIComponent(trimmed)}&limit=6`)
        .then((r) => r.json())
        .then((d: { products?: ProductWithDetails[] }) => {
          setResults(d.products || []);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    addSearchTerm(clean);
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal/55 backdrop-blur-xs flex items-start justify-center pt-10 sm:pt-16 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search VIRSA GHAR"
    >
      <div className="bg-ivory border border-beige max-w-3xl w-full shadow-2xl overflow-hidden">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-5 py-4 border-b border-beige"
        >
          <Search className="w-5 h-5 text-maroon shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by jutti name, Phulkari, SKU, colour, or occasion..."
            className="flex-1 bg-transparent text-base text-charcoal placeholder:text-charcoal/45 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] hover:bg-maroon transition-colors"
          >
            Search
          </button>
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 text-charcoal/70 hover:text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {!query.trim() ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark font-medium pb-3">
                  Popular Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        addSearchTerm(term);
                        setSearchOpen(false);
                        router.push(`/search?q=${encodeURIComponent(term)}`);
                      }}
                      className="px-3 py-1.5 bg-cream border border-beige text-xs hover:border-maroon hover:text-maroon transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {recentSearches.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark font-medium pb-3">
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(`/search?q=${encodeURIComponent(term)}`);
                        }}
                        className="px-3 py-1.5 border border-beige text-xs text-charcoal/80 hover:border-maroon"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : loading ? (
            <p className="text-sm text-charcoal/65">Searching collection...</p>
          ) : results.length === 0 ? (
            <div className="space-y-3 py-4">
              <p className="text-sm text-charcoal/80">
                No exact matches found for &ldquo;{query}&rdquo;.
              </p>
              <p className="text-xs text-charcoal/65">
                Try searching for Phulkari, Wedding, Maroon, Gold, or Everyday.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark font-medium">
                  Suggested Juttis
                </p>
                <Link
                  href={`/search?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => {
                    addSearchTerm(query.trim());
                    setSearchOpen(false);
                  }}
                  className="text-xs text-maroon underline underline-offset-4"
                >
                  View all results →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={() => {
                      addSearchTerm(query.trim());
                      setSearchOpen(false);
                    }}
                    className="flex items-center gap-3 p-2.5 border border-beige bg-cream/60 hover:border-maroon transition-colors"
                  >
                    <img
                      src={p.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg"}
                      alt={p.name}
                      className="w-14 h-16 object-cover border border-beige shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="editorial-heading text-base truncate">{p.name}</p>
                      <p className="text-xs text-charcoal/65">
                        {p.category_name} · ₹{p.selling_price_inr.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
