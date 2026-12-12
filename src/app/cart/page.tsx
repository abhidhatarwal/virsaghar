"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function CartPage() {
  const {
    settings,
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    user,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [discountInr, setDiscountInr] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState("");

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMsg("");
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponInput,
        subtotalInr: cartSubtotal,
        customerEmail: user?.email,
        productIds: cart.map((c) => c.productId),
      }),
    });
    const data = (await res.json()) as {
      valid: boolean;
      code?: string;
      discountInr: number;
      message: string;
    };
    setCouponMsg(data.message);
    if (data.valid && data.code) {
      setDiscountInr(data.discountInr);
      setAppliedCoupon(data.code);
    } else {
      setDiscountInr(0);
      setAppliedCoupon("");
    }
  };

  const afterDiscount = Math.max(0, cartSubtotal - discountInr);
  const threshold = settings.free_shipping_threshold_inr;
  const standardShipping =
    threshold !== null && afterDiscount >= threshold
      ? 0
      : settings.standard_shipping_inr;
  const estimatedTotal = afterDiscount + (cart.length > 0 ? standardShipping : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-beige space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Your Order Summary
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Shopping Bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <p className="editorial-heading text-3xl">Your shopping bag is empty</p>
          <p className="text-sm text-charcoal/70">
            Discover our Phulkari, Wedding and Everyday Punjabi juttis.
          </p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-maroon transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8">
          <div className="lg:col-span-8 space-y-5">
            {threshold !== null && (
              <div className="p-4 bg-cream border border-beige text-xs">
                {afterDiscount >= threshold ? (
                  <p className="text-maroon font-medium">
                    Complimentary standard shipping unlocked for your order.
                  </p>
                ) : (
                  <p>
                    Add ₹{(threshold - afterDiscount).toLocaleString("en-IN")} more for
                    complimentary standard shipping.
                  </p>
                )}
              </div>
            )}

            <div className="divide-y divide-beige border-t border-b border-beige">
              {cart.map((item) => (
                <div
                  key={item.variantId}
                  className="py-6 flex gap-5 items-center"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="w-24 h-28 bg-cream border border-beige shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <Link
                      href={`/products/${item.slug}`}
                      className="editorial-heading text-xl sm:text-2xl hover:text-maroon"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-charcoal/70">
                      Colour: {item.colourName} · Indian Size: {item.size}
                    </p>
                    <p className="text-sm font-medium">
                      ₹{item.priceInr.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4">
                    <div className="inline-flex items-center border border-beige bg-cream">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateCartQuantity(item.variantId, item.quantity - 1)
                        }
                        className="p-2 hover:text-maroon"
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
                        className="p-2 hover:text-maroon disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-sm font-semibold min-w-[76px] text-right">
                      ₹{(item.priceInr * item.quantity).toLocaleString("en-IN")}
                    </p>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.variantId)}
                      className="text-charcoal/45 hover:text-maroon p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-cream border border-beige p-6 space-y-5">
              <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-3">
                Order Summary
              </h2>

              <form onSubmit={applyCoupon} className="space-y-2">
                <label className="text-[11px] uppercase tracking-[0.16em] text-charcoal/80 block">
                  Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. WELCOME10"
                    className="flex-1 px-3 py-2 bg-ivory border border-beige text-xs uppercase"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-charcoal text-ivory text-xs uppercase tracking-[0.14em]"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && <p className="text-xs text-maroon">{couponMsg}</p>}
              </form>

              <div className="space-y-2.5 text-sm border-t border-beige pt-4">
                <div className="flex justify-between">
                  <span className="text-charcoal/75">Subtotal</span>
                  <span>₹{cartSubtotal.toLocaleString("en-IN")}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-maroon">
                    <span>Discount ({appliedCoupon})</span>
                    <span>−₹{discountInr.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-charcoal/75">Estimated Standard Shipping</span>
                  <span>
                    {standardShipping === 0
                      ? "Complimentary"
                      : `₹${standardShipping.toLocaleString("en-IN")}`}
                  </span>
                </div>
                <p className="text-[11px] text-charcoal/60">
                  Est. delivery: {settings.delivery_estimate_standard}
                </p>
                <div className="flex justify-between pt-3 border-t border-beige text-base font-semibold">
                  <span>Estimated Total</span>
                  <span>₹{estimatedTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <Link
                href={
                  appliedCoupon
                    ? `/checkout?coupon=${encodeURIComponent(appliedCoupon)}`
                    : "/checkout"
                }
                className="block w-full py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-center text-xs uppercase tracking-[0.18em] font-medium"
              >
                PROCEED TO CHECKOUT
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
