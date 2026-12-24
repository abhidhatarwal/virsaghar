"use client";

import React, { useEffect, useState } from "react";
import { Check, PackageSearch, Truck } from "lucide-react";
import type { Order } from "@/lib/types";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [courierInfo, setCourierInfo] = useState<{
    live?: boolean;
    message?: string;
    courierName?: string;
    currentStatus?: string;
    trackingUrl?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const performLookup = async (num: string, ct: string) => {
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(num)}&contact=${encodeURIComponent(ct)}`
      );
      const d = (await res.json()) as {
        order?: Order;
        courierTracking?: typeof courierInfo;
        error?: string;
      };
      if (!res.ok || !d.order) {
        setOrder(null);
        setErrorMsg(d.error || "Order not found.");
      } else {
        setOrder(d.order);
        setCourierInfo(d.courierTracking || null);
      }
    } catch {
      setErrorMsg("Unable to fetch tracking details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const num = sp.get("orderNumber") || "";
    const ct = sp.get("contact") || "";
    if (num) setOrderNumber(num);
    if (ct) setContact(ct);
    if (num && ct) {
      void performLookup(num, ct);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderNumber, contact);
  };

  const progressSteps = [
    "Order Placed",
    "Payment Confirmed",
    "Processing",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Shipment Status
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Track Your Order
        </h1>
        <p className="text-sm text-charcoal/75 max-w-lg mx-auto">
          Enter your VIRSA GHAR Order ID along with your registered email address or mobile
          number.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-cream border border-beige p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="text-xs uppercase tracking-[0.14em] block pb-1">
            Order ID *
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. VG-2026-1001"
            className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
          />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.14em] block pb-1">
            Email or Mobile *
          </label>
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Registered email or phone"
            className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="py-2.5 px-6 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em] h-[42px]"
        >
          {loading ? "Checking..." : "Track Order"}
        </button>
      </form>

      <p className="text-center text-xs text-charcoal/60">
        Need help locating your Order ID? Check your order confirmation email or reach out via{" "}
        <a href="/contact" className="text-maroon underline underline-offset-4">
          Customer Care
        </a>
        .
      </p>

      {errorMsg && (
        <div className="p-4 bg-cream border border-maroon text-sm text-maroon text-center">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="bg-cream border border-beige p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige pb-4">
            <div className="flex items-center gap-3">
              <PackageSearch className="w-6 h-6 text-maroon" />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-charcoal/65">
                  Order {order.order_number}
                </p>
                <p className="editorial-heading text-2xl font-medium">
                  Current Status: <span className="text-maroon">{order.order_status}</span>
                </p>
              </div>
            </div>
            <div className="text-right text-xs">
              <p className="text-charcoal/65">Order Total</p>
              <p className="font-semibold text-base">
                ₹{order.total_inr.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Visual Step Bar */}
          {!["Cancelled", "Return Requested", "Refunded"].includes(order.order_status) && (
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
              {progressSteps.map((step, idx) => {
                const currentIdx = progressSteps.indexOf(order.order_status);
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step}
                    className={`p-2.5 border text-center text-[11px] ${
                      done
                        ? "border-maroon bg-ivory text-charcoal font-medium"
                        : "border-beige/70 text-charcoal/45"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full mx-auto mb-1.5 flex items-center justify-center ${
                        done ? "bg-maroon text-ivory" : "bg-beige text-charcoal/50"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </div>
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Courier Info */}
          {(order.tracking_number || courierInfo) && (
            <div className="p-4 bg-ivory border border-beige flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-maroon" />
                <div>
                  <p className="font-medium">
                    Courier: {courierInfo?.courierName || order.shipping_partner || "Assigned Partner"}
                    {order.tracking_number ? ` · AWB: ${order.tracking_number}` : ""}
                  </p>
                  {courierInfo?.message && (
                    <p className="text-charcoal/65">{courierInfo.message}</p>
                  )}
                </div>
              </div>
              {(courierInfo?.trackingUrl || order.tracking_url) && (
                <a
                  href={courierInfo?.trackingUrl || order.tracking_url || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-maroon underline font-medium"
                >
                  Courier Link →
                </a>
              )}
            </div>
          )}

          {/* Timeline History */}
          <div className="space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold">
              Order Activity Log
            </h2>
            <div className="space-y-3 border-l-2 border-beige pl-4">
              {order.history?.map((h) => (
                <div key={h.id} className="text-xs space-y-0.5">
                  <p className="font-semibold text-charcoal">{h.status}</p>
                  <p className="text-charcoal/75">{h.note}</p>
                  <p className="text-charcoal/50">
                    {new Date(h.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
