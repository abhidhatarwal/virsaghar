"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ProductWithDetails } from "@/lib/types";

export default function WishlistPage() {
  const { wishlistIds, toggleWishlist, setQuickViewProduct } = useStore();
  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products?limit=100")
      .then((r) => r.json())
      .then((d: { products?: ProductWithDetails[] }) => {
        setProducts(d.products || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-beige space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Saved Favourites
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Your Wishlist
        </h1>
      </div>

      {loading ? (
        <p className="py-12 text-sm text-charcoal/70">Loading your saved pairs...</p>
      ) : savedProducts.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <Heart className="w-8 h-8 text-maroon/60 mx-auto" strokeWidth={1.4} />
          <h2 className="editorial-heading text-2xl">Your wishlist is empty</h2>
          <p className="text-sm text-charcoal/70 max-w-md mx-auto">
            Save pairs you love while browsing. Signed-in accounts keep your wishlist synced
            across devices.
          </p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-maroon transition-colors"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
          {savedProducts.map((p) => {
            const img = p.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg";
            return (
              <div
                key={p.id}
                className="border border-beige bg-cream flex flex-col justify-between"
              >
                <Link
                  href={`/products/${p.slug}`}
                  className="block aspect-[3/4] overflow-hidden"
                >
                  <img
                    src={img}
                    alt={p.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </Link>
                <div className="p-4 bg-ivory space-y-3 border-t border-beige">
                  <div>
                    <Link
                      href={`/products/${p.slug}`}
                      className="editorial-heading text-xl hover:text-maroon"
                    >
                      {p.name}
                    </Link>
                    <p className="text-sm font-medium pt-0.5">
                      ₹{p.selling_price_inr.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setQuickViewProduct(p)}
                      className="flex-1 py-2.5 bg-charcoal text-ivory hover:bg-maroon text-[11px] uppercase tracking-[0.16em] transition-colors"
                    >
                      Select Size & Add
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${p.name} from wishlist`}
                      onClick={() => void toggleWishlist(p.id)}
                      className="px-3 border border-beige hover:border-maroon text-charcoal/70 hover:text-maroon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
