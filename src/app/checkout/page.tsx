"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { Order } from "@/lib/types";
import { trackEvent } from "@/lib/track";

interface ActiveYoupiSession {
  provider: "external_youpi" | "builtin_upi";
  orderId: string;
  orderNumber: string;
  paymentId: string;
  totalInr: number;
  checkoutUrl?: string;
  payeeVpa?: string;
  payeeName?: string;
  upiUri?: string;
  qrDataUri?: string;
  appLinks?: {
    generic: string;
    gpay: string;
    phonepe: string;
    paytm: string;
    bhim: string;
  };
  expiresAt?: string;
}

const YOUPI_SESSION_KEY = "vg_active_youpi_session";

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
  const [paymentMethod, setPaymentMethod] = useState<"youpi" | "cod">(
    settings.cod_enabled ? "cod" : "youpi"
  );
  const [giftPackaging, setGiftPackaging] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [discountInr, setDiscountInr] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");

  const [youpiConfigured, setYoupiConfigured] = useState<boolean | null>(null);
  const [activeYoupi, setActiveYoupi] = useState<ActiveYoupiSession | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [utrSubmitting, setUtrSubmitting] = useState(false);
  const [utrError, setUtrError] = useState("");
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [manualReviewOrder, setManualReviewOrder] = useState<Order | null>(null);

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
    fetch("/api/checkout/status")
      .then((r) => r.json())
      .then((d: { youpiConfigured?: boolean }) => {
        const configured = Boolean(d.youpiConfigured);
        setYoupiConfigured(configured);
        if (configured) {
          setPaymentMethod("youpi");
        }
      })
      .catch(() => setYoupiConfigured(false));
  }, []);

  const syncYoupiStatus = useCallback(
    async (session: ActiveYoupiSession) => {
      setCheckingStatus(true);
      try {
        const res = await fetch(
          `/api/checkout/youpi-status?orderId=${encodeURIComponent(
            session.orderId
          )}&paymentId=${encodeURIComponent(session.paymentId)}`,
          { cache: "no-store" }
        );
        const d = (await res.json()) as {
          paymentStatus?: string;
          order?: Order;
        };
        if (d.paymentStatus === "paid" && d.order) {
          try {
            sessionStorage.removeItem(YOUPI_SESSION_KEY);
          } catch {}
          setActiveYoupi(null);
          trackEvent(
            {
              event_type: "order_completed",
              path: "/checkout",
              label: d.order.order_number,
              metadata: { totalInr: d.order.total_inr, method: "youpi" },
            },
            true
          );
          clearCart();
          setConfirmedOrder(d.order);
        } else if (d.paymentStatus === "manual_review" && d.order) {
          try {
            sessionStorage.removeItem(YOUPI_SESSION_KEY);
          } catch {}
          setActiveYoupi(null);
          clearCart();
          setManualReviewOrder(d.order);
        } else if (d.paymentStatus === "failed") {
          try {
            sessionStorage.removeItem(YOUPI_SESSION_KEY);
          } catch {}
          setActiveYoupi(null);
          setErrorMsg(
            "Payment expired or failed. Reserved items were released back to stock."
          );
        }
      } finally {
        setCheckingStatus(false);
      }
    },
    [clearCart]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const c = params.get("coupon");
    if (c) setCouponCode(c);

    const returningOrderId = params.get("youpi_order");
    try {
      const saved = sessionStorage.getItem(YOUPI_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ActiveYoupiSession;
        if (!returningOrderId || parsed.orderId === returningOrderId) {
          setActiveYoupi(parsed);
          void syncYoupiStatus(parsed);
        }
      }
    } catch {}
  }, [syncYoupiStatus]);

  useEffect(() => {
    if (!activeYoupi || confirmedOrder || manualReviewOrder) return;
    const timer = setInterval(() => {
      void syncYoupiStatus(activeYoupi);
    }, 3500);
    return () => clearInterval(timer);
  }, [activeYoupi, confirmedOrder, manualReviewOrder, syncYoupiStatus]);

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

  const handleCancelYoupiSession = async () => {
    if (!activeYoupi) return;
    await fetch("/api/checkout/youpi-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: activeYoupi.orderId,
        paymentId: activeYoupi.paymentId,
        reason: "Customer cancelled UPI checkout session.",
      }),
    });
    try {
      sessionStorage.removeItem(YOUPI_SESSION_KEY);
    } catch {}
    setActiveYoupi(null);
    setErrorMsg("Payment session cancelled. Your reserved items have been released.");
  };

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
        youpi?: { paymentId: string; checkoutUrl: string; status: string };
        builtinUpi?: {
          paymentId: string;
          provider: "builtin_upi";
          payeeVpa: string;
          payeeName: string;
          amountInr: number;
          upiUri: string;
          qrDataUri: string;
          appLinks: {
            generic: string;
            gpay: string;
            phonepe: string;
            paytm: string;
            bhim: string;
          };
          expiresAt: string;
        };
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

      if (data.builtinUpi) {
        const sessionObj: ActiveYoupiSession = {
          provider: "builtin_upi",
          orderId: data.order.id,
          orderNumber: data.order.order_number,
          paymentId: data.builtinUpi.paymentId,
          totalInr: data.order.total_inr,
          payeeVpa: data.builtinUpi.payeeVpa,
          payeeName: data.builtinUpi.payeeName,
          upiUri: data.builtinUpi.upiUri,
          qrDataUri: data.builtinUpi.qrDataUri,
          appLinks: data.builtinUpi.appLinks,
          expiresAt: data.builtinUpi.expiresAt,
        };
        try {
          sessionStorage.setItem(YOUPI_SESSION_KEY, JSON.stringify(sessionObj));
        } catch {}
        setUtrInput("");
        setUtrError("");
        setActiveYoupi(sessionObj);
        setSubmitting(false);
        return;
      }

      // External YouPI-PG UPI Flow
      if (!data.youpi?.checkoutUrl || !data.youpi?.paymentId) {
        setErrorMsg("UPI payment session details were not returned.");
        setSubmitting(false);
        return;
      }

      const sessionObj: ActiveYoupiSession = {
        provider: "external_youpi",
        orderId: data.order.id,
        orderNumber: data.order.order_number,
        paymentId: data.youpi.paymentId,
        checkoutUrl: data.youpi.checkoutUrl,
        totalInr: data.order.total_inr,
      };
      try {
        sessionStorage.setItem(YOUPI_SESSION_KEY, JSON.stringify(sessionObj));
      } catch {}
      setActiveYoupi(sessionObj);
      setSubmitting(false);
      window.open(data.youpi.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch {
      setErrorMsg("Unexpected checkout error. Please try again.");
      setSubmitting(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeYoupi) return;
    setUtrError("");
    setUtrSubmitting(true);
    try {
      const res = await fetch("/api/checkout/youpi-status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeYoupi.orderId,
          paymentId: activeYoupi.paymentId,
          utr: utrInput.trim(),
        }),
      });
      const d = (await res.json()) as {
        error?: string;
        paymentStatus?: string;
        order?: Order;
      };
      if (!res.ok || !d.order) {
        setUtrError(d.error || "Unable to verify UTR format. Please check and retry.");
        setUtrSubmitting(false);
        return;
      }
      try {
        sessionStorage.removeItem(YOUPI_SESSION_KEY);
      } catch {}
      setActiveYoupi(null);
      clearCart();
      if (d.paymentStatus === "paid") {
        setConfirmedOrder(d.order);
      } else {
        setManualReviewOrder(d.order);
      }
    } catch {
      setUtrError("Network error while submitting UTR. Please retry.");
    } finally {
      setUtrSubmitting(false);
    }
  };

  if (manualReviewOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="bg-cream border border-beige p-8 sm:p-10 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-gold-dark mx-auto" />
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
            UPI Reference Submitted
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Awaiting Bank Verification
          </h1>
          <p className="text-sm text-charcoal/80 max-w-md mx-auto">
            Your UTR has been recorded for order{" "}
            <strong className="text-charcoal">{manualReviewOrder.order_number}</strong>.
            Our team will verify the credit and confirm dispatch shortly.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(manualReviewOrder.order_number)}&contact=${encodeURIComponent(manualReviewOrder.customer_email)}`}
              className="px-6 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-maroon transition-colors"
            >
              Track Order
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 border border-charcoal text-charcoal text-xs uppercase tracking-[0.18em] hover:bg-charcoal hover:text-ivory transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (activeYoupi && !confirmedOrder) {
    if (activeYoupi.provider === "builtin_upi" && activeYoupi.qrDataUri) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <div className="bg-cream border border-beige p-6 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-maroon">
                  VIRSA GHAR Direct UPI Checkout
                </p>
                <h1 className="editorial-heading text-2xl sm:text-3xl font-medium">
                  Order {activeYoupi.orderNumber}
                </h1>
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase tracking-[0.16em] text-charcoal/60 block">
                  Amount Payable
                </span>
                <span className="text-2xl font-semibold text-maroon">
                  ₹{activeYoupi.totalInr.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 bg-white border border-beige p-5 flex flex-col items-center space-y-3">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-charcoal/70">
                  <QrCode className="w-3.5 h-3.5 text-maroon" />
                  <span>Scan With Any UPI App</span>
                </div>
                <img
                  src={activeYoupi.qrDataUri}
                  alt={`UPI QR Code for Order ${activeYoupi.orderNumber}`}
                  className="w-52 h-52 border border-beige/60"
                />
                <div className="w-full pt-2 border-t border-beige text-center space-y-1">
                  <p className="text-[11px] text-charcoal/60">
                    Payee: <strong className="text-charcoal">{activeYoupi.payeeName}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeYoupi.payeeVpa) {
                        void navigator.clipboard.writeText(activeYoupi.payeeVpa);
                        setCopiedVpa(true);
                        setTimeout(() => setCopiedVpa(false), 2000);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cream border border-beige text-xs font-mono hover:border-maroon transition-colors"
                  >
                    <span>{activeYoupi.payeeVpa}</span>
                    <Copy className="w-3 h-3 text-maroon" />
                    {copiedVpa && <span className="text-[10px] text-maroon font-sans">Copied</span>}
                  </button>
                </div>
              </div>

              <div className="md:col-span-7 space-y-5">
                {activeYoupi.appLinks && (
                  <div className="space-y-2.5">
                    <p className="text-xs uppercase tracking-[0.16em] text-charcoal/70 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-maroon" />
                      <span>Or Tap to Pay on Mobile</span>
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <a
                        href={activeYoupi.appLinks.generic}
                        className="px-3 py-2.5 bg-charcoal text-ivory text-center uppercase tracking-[0.12em] font-medium hover:bg-maroon transition-colors col-span-2"
                      >
                        Open Installed UPI App
                      </a>
                      <a
                        href={activeYoupi.appLinks.gpay}
                        className="px-3 py-2 bg-ivory border border-beige text-center hover:border-maroon transition-colors"
                      >
                        Google Pay
                      </a>
                      <a
                        href={activeYoupi.appLinks.phonepe}
                        className="px-3 py-2 bg-ivory border border-beige text-center hover:border-maroon transition-colors"
                      >
                        PhonePe
                      </a>
                      <a
                        href={activeYoupi.appLinks.paytm}
                        className="px-3 py-2 bg-ivory border border-beige text-center hover:border-maroon transition-colors"
                      >
                        Paytm
                      </a>
                      <a
                        href={activeYoupi.appLinks.bhim}
                        className="px-3 py-2 bg-ivory border border-beige text-center hover:border-maroon transition-colors"
                      >
                        BHIM / Other
                      </a>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitUtr} className="bg-ivory border border-beige p-4 space-y-3">
                  <div>
                    <label className="text-xs uppercase tracking-[0.14em] font-medium block pb-1">
                      Step 2: Enter 12-Digit UPI Reference / UTR Number *
                    </label>
                    <p className="text-[11px] text-charcoal/70 pb-2">
                      After completing payment of ₹{activeYoupi.totalInr.toLocaleString("en-IN")}, enter your UPI Transaction ID / UTR below to submit for verification.
                    </p>
                    <input
                      type="text"
                      required
                      minLength={10}
                      maxLength={22}
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value.toUpperCase())}
                      placeholder="e.g. 436128901234"
                      className="w-full px-3.5 py-2.5 bg-cream border border-beige text-sm font-mono uppercase focus:border-maroon focus:outline-none"
                    />
                  </div>
                  {utrError && <p className="text-xs text-maroon">{utrError}</p>}
                  <button
                    type="submit"
                    disabled={utrSubmitting}
                    className="w-full py-3 bg-maroon text-ivory hover:bg-maroon-dark text-xs uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-60"
                  >
                    {utrSubmitting ? "Submitting Reference..." : "Confirm UPI Payment & Submit UTR"}
                  </button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => void syncYoupiStatus(activeYoupi)}
                    disabled={checkingStatus}
                    className="inline-flex items-center gap-1.5 text-charcoal/75 hover:text-maroon"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
                    <span>{checkingStatus ? "Checking..." : "Refresh Status"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCancelYoupiSession()}
                    className="text-charcoal/65 underline underline-offset-4 hover:text-maroon"
                  >
                    Cancel &amp; Release Reserved Pairs
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-cream border border-beige p-8 sm:p-10 space-y-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.22em] text-maroon">
            Complete UPI Payment
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Order {activeYoupi.orderNumber}
          </h1>
          <p className="text-sm text-charcoal/80">
            Amount Payable:{" "}
            <strong className="text-charcoal">
              ₹{activeYoupi.totalInr.toLocaleString("en-IN")}
            </strong>
          </p>
          <p className="text-xs text-charcoal/70 max-w-md mx-auto">
            Complete your UPI QR or app payment in the secure YouPI checkout tab. This page automatically updates once payment confirmation arrives.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <a
              href={activeYoupi.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-maroon text-ivory hover:bg-maroon-dark text-xs uppercase tracking-[0.18em] font-medium transition-colors"
            >
              <span>Open UPI Payment Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => void syncYoupiStatus(activeYoupi)}
              disabled={checkingStatus}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-charcoal text-charcoal hover:bg-charcoal hover:text-ivory text-xs uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
              <span>{checkingStatus ? "Checking..." : "Check Payment Status"}</span>
            </button>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => void handleCancelYoupiSession()}
              className="text-xs text-charcoal/65 underline underline-offset-4 hover:text-maroon"
            >
              Cancel &amp; Release Reserved Pairs
            </button>
          </div>
        </div>
      </div>
    );
  }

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
                  setPaymentMethod("youpi");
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
                  paymentMethod === "youpi"
                    ? "border-maroon bg-cream"
                    : "border-beige"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "youpi"}
                      onChange={() => setPaymentMethod("youpi")}
                      className="accent-maroon"
                    />
                    <span className="text-sm font-medium">
                      UPI Payment via YouPI Gateway (GPay, PhonePe, Paytm, BHIM)
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-maroon" />
                </div>
                {youpiConfigured === false && (
                  <p className="text-xs text-charcoal/75 mt-2 pl-6">
                    Online UPI payments are currently unavailable. Please select Cash on Delivery below to complete your order.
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
