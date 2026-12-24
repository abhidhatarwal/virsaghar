"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Gift, Lock, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { Order } from "@/lib/types";
import { trackEvent } from "@/lib/track";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

export default function CheckoutPage() {
  const { settings, cart, cartSubtotal, user, clearCart } = useStore();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [houseFlat, setHouseFlat] = useState("");
  const [streetLocality, setStreetLocality] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pinCode, setPinCode] = useState("");

  const [differentBilling, setDifferentBilling] = useState(false);
  const [billHouse, setBillHouse] = useState("");
  const [billStreet, setBillStreet] = useState("");
  const [billCity, setBillCity] = useState("");
  const [billState, setBillState] = useState("");
  const [billPin, setBillPin] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">(
    "standard"
  );
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">(
    settings.cod_enabled ? "cod" : "razorpay"
  );
  const [giftPackaging, setGiftPackaging] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [discountInr, setDiscountInr] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");

  const [razorpayConfigured, setRazorpayConfigured] = useState<boolean | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (cart.length > 0) {
      trackEvent({
        event_type: "checkout_start",
        path: "/checkout",
        label: `Items: ${cart.length}`,
        metadata: { subtotal: cartSubtotal },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      if (!fullName) setFullName(user.full_name);
      if (!email) setEmail(user.email);
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, fullName, email, phone]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { integrations?: { razorpay?: { configured: boolean } } }) => {
        setRazorpayConfigured(Boolean(d.integrations?.razorpay?.configured));
      })
      .catch(() => setRazorpayConfigured(false));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const c = params.get("coupon");
    if (c) setCouponCode(c);
  }, []);

  const handleApplyCoupon = async () => {
    setCouponMessage("");
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        subtotalInr: cartSubtotal,
        customerEmail: email,
        productIds: cart.map((c) => c.productId),
      }),
    });
    const data = (await res.json()) as {
      valid: boolean;
      code?: string;
      discountInr: number;
      message: string;
    };
    setCouponMessage(data.message);
    setDiscountInr(data.valid ? data.discountInr : 0);
  };

  const afterDiscount = Math.max(0, cartSubtotal - discountInr);
  const freeThreshold = settings.free_shipping_threshold_inr;
  let shippingInr =
    deliveryMethod === "express"
      ? settings.express_shipping_inr
      : freeThreshold !== null && afterDiscount >= freeThreshold
        ? 0
        : settings.standard_shipping_inr;
  if (paymentMethod === "cod") {
    shippingInr += settings.cod_fee_inr;
  }
  const finalTotal = afterDiscount + shippingInr;

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fullName,
          customerEmail: email,
          customerPhone: phone,
          shippingAddress: {
            full_name: fullName,
            phone,
            email,
            house_flat: houseFlat,
            street_locality: streetLocality,
            landmark,
            city,
            state: stateName,
            pin_code: pinCode,
            country: "India",
          },
          billingAddress: differentBilling
            ? {
                full_name: fullName,
                phone,
                email,
                house_flat: billHouse,
                street_locality: billStreet,
                city: billCity,
                state: billState,
                pin_code: billPin,
                country: "India",
              }
            : null,
          deliveryMethod: paymentMethod === "cod" ? "cod" : deliveryMethod,
          paymentMethod,
          items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
          couponCode: discountInr > 0 ? couponCode : null,
          giftPackaging,
          giftMessage,
          idempotencyKey,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        order?: Order;
        razorpay?: { orderId: string; amount: number; currency: string; keyId: string };
      };

      if (!res.ok || !data.order) {
        setErrorMsg(data.error || "Unable to place order.");
        setSubmitting(false);
        return;
      }

      if (paymentMethod === "cod") {
        trackEvent(
          {
            event_type: "order_completed",
            path: "/checkout",
            label: data.order.order_number,
            metadata: { totalInr: data.order.total_inr, method: "cod" },
          },
          true
        );
        clearCart();
        setConfirmedOrder(data.order);
        setSubmitting(false);
        return;
      }

      // Razorpay Flow
      if (!data.razorpay) {
        setErrorMsg("Razorpay order details were not returned.");
        setSubmitting(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setErrorMsg("Failed to load Razorpay checkout script.");
        setSubmitting(false);
        return;
      }

      const orderId = data.order.id;
      const rzp = new window.Razorpay({
        key: data.razorpay.keyId,
        amount: data.razorpay.amount,
        currency: data.razorpay.currency,
        name: settings.brand_name,
        description: `Order ${data.order.order_number}`,
        order_id: data.razorpay.orderId,
        prefill: {
          name: fullName,
          email,
          contact: phone,
        },
        theme: { color: "#762F38" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/checkout/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId,
              action: "verify",
              ...response,
            }),
          });
          const verifyData = (await verifyRes.json()) as {
            ok?: boolean;
            order?: Order;
            error?: string;
          };
          if (verifyRes.ok && verifyData.order) {
            trackEvent(
              {
                event_type: "order_completed",
                path: "/checkout",
                label: verifyData.order.order_number,
                metadata: { totalInr: verifyData.order.total_inr, method: "razorpay" },
              },
              true
            );
            clearCart();
            setConfirmedOrder(verifyData.order);
          } else {
            setErrorMsg(verifyData.error || "Payment verification failed.");
          }
          setSubmitting(false);
        },
        modal: {
          ondismiss: async () => {
            await fetch("/api/checkout/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId,
                action: "failed",
                reason: "Checkout window closed before payment completion.",
              }),
            });
            setErrorMsg("Payment was cancelled. Your inventory reservation has been released.");
            setSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", async (resp) => {
        await fetch("/api/checkout/verify-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            action: "failed",
            reason: resp.error?.description || "Payment failed",
          }),
        });
        setErrorMsg(resp.error?.description || "Payment failed. Please try again.");
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      setErrorMsg("Unexpected checkout error. Please try again.");
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="bg-cream border border-beige p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-maroon">
            <CheckCircle2 className="w-8 h-8" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">
                Order Confirmation
              </p>
              <h1 className="editorial-heading text-3xl sm:text-4xl font-medium text-charcoal">
                Thank You, {confirmedOrder.customer_name}
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-beige text-xs">
            <div>
              <span className="text-charcoal/60 block">Order ID</span>
              <span className="font-semibold text-sm">{confirmedOrder.order_number}</span>
            </div>
            <div>
              <span className="text-charcoal/60 block">Payment</span>
              <span className="font-medium uppercase">{confirmedOrder.payment_method}</span>
            </div>
            <div>
              <span className="text-charcoal/60 block">Status</span>
              <span className="font-medium text-maroon">{confirmedOrder.order_status}</span>
            </div>
            <div>
              <span className="text-charcoal/60 block">Total</span>
              <span className="font-semibold text-sm">
                ₹{confirmedOrder.total_inr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] font-semibold">
              Items Ordered
            </p>
            {confirmedOrder.items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-sm py-2 border-b border-beige/60"
              >
                <span>
                  {item.product_name} ({item.colour_name}, Size {item.size}) × {item.quantity}
                </span>
                <span className="font-medium">
                  ₹{item.line_total_inr.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(confirmedOrder.order_number)}`}
              className="px-6 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] hover:bg-maroon transition-colors"
            >
              Track Your Order
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 border border-charcoal text-xs uppercase tracking-[0.16em] hover:bg-ivory transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="editorial-heading text-3xl">Your bag is empty</h1>
        <Link
          href="/shop"
          className="inline-block px-7 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="pb-8 border-b border-beige flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
            Secure Checkout
          </p>
          <h1 className="editorial-heading text-4xl font-medium">
            Complete Your Order
          </h1>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs text-charcoal/70">
          <Lock className="w-3.5 h-3.5 text-maroon" />
          <span>Encrypted Server-Side Order Verification</span>
        </div>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8"
      >
        <div className="lg:col-span-7 space-y-8">
          {/* Customer Details */}
          <section className="space-y-4">
            <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-2">
              1. Customer & Shipping Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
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
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  House / Flat Number *
                </label>
                <input
                  type="text"
                  required
                  value={houseFlat}
                  onChange={(e) => setHouseFlat(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  Street / Locality *
                </label>
                <input
                  type="text"
                  required
                  value={streetLocality}
                  onChange={(e) => setStreetLocality(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  PIN Code (6 digits) *
                </label>
                <input
                  type="text"
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-[0.14em] block pb-1">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={differentBilling}
                onChange={(e) => setDifferentBilling(e.target.checked)}
                className="accent-maroon"
              />
              <span>Billing address differs from shipping address</span>
            </label>

            {differentBilling && (
              <div className="p-4 bg-cream border border-beige grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Billing House / Flat"
                  value={billHouse}
                  onChange={(e) => setBillHouse(e.target.value)}
                  className="px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Billing Street / Locality"
                  value={billStreet}
                  onChange={(e) => setBillStreet(e.target.value)}
                  className="px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Billing City"
                  value={billCity}
                  onChange={(e) => setBillCity(e.target.value)}
                  className="px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Billing State"
                  value={billState}
                  onChange={(e) => setBillState(e.target.value)}
                  className="px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <input
                  type="text"
                  required
                  pattern="\d{6}"
                  placeholder="Billing PIN Code"
                  value={billPin}
                  onChange={(e) => setBillPin(e.target.value)}
                  className="px-3 py-2 bg-ivory border border-beige text-xs"
                />
              </div>
            )}
          </section>

          {/* Delivery Method */}
          <section className="space-y-4">
            <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-2">
              2. Delivery Option
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryMethod("standard")}
                className={`p-4 border text-left space-y-1 ${
                  deliveryMethod === "standard"
                    ? "border-maroon bg-cream"
                    : "border-beige"
                }`}
              >
                <div className="flex justify-between text-sm font-medium">
                  <span>Standard Delivery</span>
                  <span>
                    {freeThreshold !== null && afterDiscount >= freeThreshold
                      ? "Free"
                      : `₹${settings.standard_shipping_inr}`}
                  </span>
                </div>
                <p className="text-xs text-charcoal/70">
                  {settings.delivery_estimate_standard}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeliveryMethod("express");
                  setPaymentMethod("razorpay");
                }}
                className={`p-4 border text-left space-y-1 ${
                  deliveryMethod === "express"
                    ? "border-maroon bg-cream"
                    : "border-beige"
                }`}
              >
                <div className="flex justify-between text-sm font-medium">
                  <span>Express Delivery</span>
                  <span>₹{settings.express_shipping_inr}</span>
                </div>
                <p className="text-xs text-charcoal/70">
                  {settings.delivery_estimate_express}
                </p>
              </button>
            </div>
          </section>

          {/* Gifting Option */}
          <section className="p-4 bg-cream border border-beige space-y-3">
            <label className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={giftPackaging}
                onChange={(e) => setGiftPackaging(e.target.checked)}
                className="accent-maroon"
              />
              <Gift className="w-4 h-4 text-maroon" />
              <span>Add Gift Note / Gift Packaging Request</span>
            </label>
            {giftPackaging && (
              <textarea
                rows={2}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Write a personal gift note to include inside the parcel..."
                className="w-full p-3 bg-ivory border border-beige text-xs"
              />
            )}
          </section>

          {/* Payment Method */}
          <section className="space-y-4">
            <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-2">
              3. Payment Method
            </h2>
            <div className="space-y-3">
              <label
                className={`block p-4 border cursor-pointer ${
                  paymentMethod === "razorpay"
                    ? "border-maroon bg-cream"
                    : "border-beige"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "razorpay"}
                      onChange={() => setPaymentMethod("razorpay")}
                      className="accent-maroon"
                    />
                    <span className="text-sm font-medium">
                      Razorpay Secure Checkout (UPI, Cards, NetBanking, Wallets)
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-maroon" />
                </div>
                {razorpayConfigured === false && (
                  <p className="text-xs text-charcoal/75 mt-2 pl-6">
                    Online card &amp; UPI payments are currently unavailable. Please select Cash on Delivery below to complete your order.
                  </p>
                )}
              </label>

              {settings.cod_enabled && (
                <label
                  className={`block p-4 border cursor-pointer ${
                    paymentMethod === "cod" ? "border-maroon bg-cream" : "border-beige"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "cod"}
                        onChange={() => {
                          setPaymentMethod("cod");
                          setDeliveryMethod("standard");
                        }}
                        className="accent-maroon"
                      />
                      <span className="text-sm font-medium">
                        Cash on Delivery (COD)
                      </span>
                    </div>
                    <span className="text-xs text-charcoal/70">
                      {settings.cod_fee_inr > 0
                        ? `+₹${settings.cod_fee_inr} COD fee`
                        : "No extra fee"}
                    </span>
                  </div>
                </label>
              )}
            </div>
          </section>
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="bg-cream border border-beige p-6 space-y-5 sticky top-28">
            <h2 className="editorial-heading text-2xl font-medium border-b border-beige pb-3">
              Your Pairs ({cart.reduce((s, c) => s + c.quantity, 0)})
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.variantId} className="flex items-center gap-3 text-xs">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-12 h-14 object-cover border border-beige"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-charcoal/70">
                      {item.colourName} · Size {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium">
                    ₹{(item.priceInr * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-beige">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code"
                className="flex-1 px-3 py-2 bg-ivory border border-beige text-xs uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 bg-charcoal text-ivory text-xs uppercase tracking-[0.14em]"
              >
                Apply
              </button>
            </div>
            {couponMessage && <p className="text-xs text-maroon">{couponMessage}</p>}

            <div className="space-y-2 text-sm border-t border-beige pt-4">
              <div className="flex justify-between">
                <span className="text-charcoal/75">Subtotal</span>
                <span>₹{cartSubtotal.toLocaleString("en-IN")}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-maroon">
                  <span>Coupon Discount</span>
                  <span>−₹{discountInr.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-charcoal/75">Shipping & COD</span>
                <span>
                  {shippingInr === 0 ? "Free" : `₹${shippingInr.toLocaleString("en-IN")}`}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-beige text-base font-semibold">
                <span>Total Payable</span>
                <span>₹{finalTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-ivory border border-maroon text-xs text-maroon"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.2em] font-medium disabled:opacity-60"
            >
              {submitting
                ? "Processing Order..."
                : paymentMethod === "cod"
                  ? "Place COD Order"
                  : `Pay ₹${finalTotal.toLocaleString("en-IN")} Securely`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
