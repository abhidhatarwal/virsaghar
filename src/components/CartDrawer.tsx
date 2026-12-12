"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "./StoreProvider";
import type { ProductWithDetails } from "@/lib/types";

export function CartDrawer() {
  const {
    settings,
    cart,
    cartSubtotal,
    isCartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    setQuickViewProduct,
  } = useStore();

  const [suggestions, setSuggestions] = useState<ProductWithDetails[]>([]);

  useEffect(() => {
    if (!isCartOpen) return;
    fetch("/api/products?bestseller=true&limit=3")
      .then((r) => r.json())
      .then((d: { products?: ProductWithDetails[] }) => {
        if (d.products) {
          const inBagIds = new Set(cart.map((c) => c.productId));
          setSuggestions(d.products.filter((p) => !inBagIds.has(p.id)).slice(0, 2));
        }
      })
      .catch(() => {});
  }, [isCartOpen, cart]);

  if (!isCartOpen) return null;

  const threshold = settings.free_shipping_threshold_inr;
  const remaining = threshold !== null ? Math.max(0, threshold - cartSubtotal) : null;
  const progressPct =
    threshold !== null && threshold > 0
      ? Math.min(100, Math.round((cartSubtotal / threshold) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
        onClick={() => setCartOpen(false)}
      />

      <aside
        aria-label="Shopping bag"
        className="relative w-full max-w-md bg-ivory h-full flex flex-col border-l border-beige shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-beige flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-maroon" strokeWidth={1.6} />
            <h2 className="editorial-heading text-2xl font-medium">Your Shopping Bag</h2>
          </div>
          <button
            type="button"
            aria-label="Close shopping bag"
            onClick={() => setCartOpen(false)}
            className="p-2 text-charcoal/70 hover:text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Configurable Free-Shipping Progress Bar (only when admin configured threshold) */}
        {threshold !== null && cart.length > 0 && (
          <div className="px-6 py-3 bg-cream border-b border-beige text-xs">
            {remaining === 0 ? (
              <p className="text-maroon font-medium">
                You have unlocked complimentary standard shipping across India.
              </p>
            ) : (
              <p className="text-charcoal/80">
                Add{" "}
                <span className="font-semibold text-charcoal">
                  ₹{remaining?.toLocaleString("en-IN")}
                </span>{" "}
                more for complimentary standard shipping.
              </p>
            )}
            <div className="w-full h-1.5 bg-beige mt-2 overflow-hidden">
              <div
                className="h-full bg-maroon transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <p className="editorial-heading text-2xl text-charcoal">
                Your bag is currently empty
              </p>
              <p className="text-sm text-charcoal/70">
                Explore our Phulkari, Embroidered and Heritage juttis to begin.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="inline-block px-7 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-maroon transition-colors"
              >
                Shop Collection
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 pb-5 border-b border-beige"
              >
                <Link
                  href={`/products/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="w-20 h-24 bg-cream border border-beige shrink-0 overflow-hidden"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="editorial-heading text-lg leading-tight hover:text-maroon"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeFromCart(item.variantId)}
                        className="text-charcoal/45 hover:text-maroon p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-charcoal/70 mt-0.5">
                      {item.colourName} · Indian Size {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-beige bg-cream">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateCartQuantity(item.variantId, item.quantity - 1)
                        }
                        className="p-1.5 hover:text-maroon"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() =>
                          updateCartQuantity(item.variantId, item.quantity + 1)
                        }
                        className="p-1.5 hover:text-maroon disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-medium">
                      ₹{(item.priceInr * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Complementary Suggestions */}
          {suggestions.length > 0 && (
            <div className="pt-4 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark font-medium">
                You May Also Love
              </p>
              <div className="grid grid-cols-1 gap-3">
                {suggestions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 p-2.5 bg-cream border border-beige"
                  >
                    <img
                      src={s.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg"}
                      alt={s.name}
                      className="w-12 h-14 object-cover border border-beige"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="editorial-heading text-base truncate">{s.name}</p>
                      <p className="text-xs text-charcoal/75">
                        ₹{s.selling_price_inr.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        setQuickViewProduct(s);
                      }}
                      className="px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-charcoal hover:bg-charcoal hover:text-ivory transition-colors"
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-beige bg-cream space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="uppercase tracking-[0.14em] text-xs text-charcoal/80">
                Subtotal
              </span>
              <span className="text-lg font-semibold">
                ₹{cartSubtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="text-xs text-charcoal/65">
              Shipping & coupon codes calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="py-3 text-center border border-charcoal text-charcoal hover:bg-ivory text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="py-3 text-center bg-maroon text-ivory hover:bg-maroon-dark text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
