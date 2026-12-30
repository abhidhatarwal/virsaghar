"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Package, RefreshCw, Shield, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { Address, Order, ProductWithDetails, Review } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const { user, authChecked, refreshUser, logout, addToCart, showToast } = useStore();
  const isStaffAccount = Boolean(user && (user.role === "admin" || user.department));

  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  const [tab, setTab] = useState<"orders" | "addresses" | "reviews" | "settings">(
    "orders"
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Address form
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrHouse, setAddrHouse] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [addrPhone, setAddrPhone] = useState("");

  // Settings form
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const loadAccountData = useCallback(async () => {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (!res.ok) return;
    const d = (await res.json()) as {
      orders: Order[];
      addresses: Address[];
      reviews: Review[];
    };
    setOrders(d.orders || []);
    setAddresses(d.addresses || []);
    setReviews(d.reviews || []);
  }, []);

  useEffect(() => {
    if (isStaffAccount) {
      router.replace("/admin");
    }
  }, [isStaffAccount, router]);

  useEffect(() => {
    if (user && !isStaffAccount) {
      setEditName(user.full_name);
      setEditPhone(user.phone || "");
      void loadAccountData();
    }
  }, [user, isStaffAccount, loadAccountData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg("");

    if (mode === "reset") {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = (await res.json()) as { message?: string; error?: string };
      setAuthMsg(d.message || d.error || "");
      return;
    }

    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, password }),
    });
    const d = (await res.json()) as {
      user?: { role: string; department?: string | null };
      error?: string;
    };
    if (!res.ok) {
      setAuthMsg(d.error || "Authentication failed.");
      return;
    }
    await refreshUser();
    if (d.user?.role === "admin" || d.user?.department) {
      router.replace("/admin");
    }
  };

  const handleReorder = async (order: Order) => {
    const res = await fetch("/api/products?limit=100");
    const d = (await res.json()) as { products?: ProductWithDetails[] };
    const prodMap = new Map((d.products || []).map((p) => [p.id, p]));
    let added = 0;

    for (const item of order.items || []) {
      const prod = prodMap.get(item.product_id);
      const variant = prod?.variants.find((v) => v.id === item.variant_id);
      if (prod && variant && variant.stock_quantity > 0) {
        addToCart({
          variantId: variant.id,
          productId: prod.id,
          slug: prod.slug,
          name: prod.name,
          colourName: variant.colour_name,
          size: variant.size,
          priceInr: prod.selling_price_inr,
          originalPriceInr: prod.original_price_inr,
          imageUrl: item.image_url || prod.images[0]?.url || "",
          quantity: Math.min(item.quantity, variant.stock_quantity),
          maxStock: variant.stock_quantity,
        });
        added++;
      }
    }

    if (added > 0) {
      router.push("/cart");
    } else {
      showToast("None of the items from this order are currently in stock.");
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        fullName: user?.full_name,
        phone: addrPhone || user?.phone || "+919800000000",
        houseFlat: addrHouse,
        streetLocality: addrStreet,
        city: addrCity,
        state: addrState,
        pinCode: addrPin,
      }),
    });
    if (res.ok) {
      setAddrHouse("");
      setAddrStreet("");
      setAddrCity("");
      setAddrState("");
      setAddrPin("");
      showToast("Address saved.");
      void loadAccountData();
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: editName,
        phone: editPhone,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      await refreshUser();
      showToast("Account settings updated.");
    } else {
      showToast(d.error || "Unable to update account settings.");
    }
  };

  if (!authChecked) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-xs uppercase tracking-[0.18em] text-charcoal/60">
        Checking session...
      </div>
    );
  }

  if (isStaffAccount) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.18em] text-maroon font-medium">
          Opening Executive &amp; Team Portal...
        </p>
        <Link
          href="/admin"
          className="inline-block px-5 py-2.5 bg-maroon text-ivory text-xs uppercase tracking-[0.16em]"
        >
          Go to Admin Portal →
        </Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-cream border border-beige p-8 space-y-6">
          <div className="text-center space-y-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">
              VIRSA GHAR Member Access
            </p>
            <h1 className="editorial-heading text-3xl font-medium">
              {mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : "Reset Password"}
            </h1>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (e.g. +9198XXXXXXXX)"
                  className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
                />
              </>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
            />

            {mode !== "reset" && (
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
              />
            )}

            {authMsg && <p className="text-xs text-maroon">{authMsg}</p>}

            <button
              type="submit"
              className="w-full py-3.5 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em]"
            >
              {mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : "Request Reset"}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-charcoal/75 pt-2 border-t border-beige">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setAuthMsg("");
              }}
              className="underline hover:text-maroon"
            >
              {mode === "login" ? "New here? Create account" : "Back to Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("reset");
                setAuthMsg("");
              }}
              className="underline hover:text-maroon"
            >
              Forgot Password?
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-beige">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
            My Profile
          </p>
          <h1 className="editorial-heading text-4xl font-medium">
            Sat Sri Akal, {user.full_name}
          </h1>
          <p className="text-xs text-charcoal/70 pt-1">
            {user.email} {user.phone ? `· ${user.phone}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-maroon text-ivory text-xs uppercase tracking-[0.16em]"
            >
              <Shield className="w-3.5 h-3.5" /> Admin Dashboard
            </Link>
          )}
          <Link
            href="/wishlist"
            className="px-4 py-2 border border-beige text-xs uppercase tracking-[0.14em] hover:border-maroon"
          >
            My Wishlist
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-beige text-xs uppercase tracking-[0.14em] hover:border-charcoal"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-beige pb-3">
        {[
          { id: "orders", label: `My Orders (${orders.length})` },
          { id: "addresses", label: `Saved Addresses (${addresses.length})` },
          { id: "reviews", label: `My Reviews (${reviews.length})` },
          { id: "settings", label: "Account Settings" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] border ${
              tab === t.id
                ? "bg-charcoal text-ivory border-charcoal"
                : "border-beige bg-cream hover:border-maroon"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 bg-cream border border-beige text-center space-y-3">
              <Package className="w-7 h-7 text-maroon mx-auto" />
              <p className="editorial-heading text-2xl">No orders placed yet</p>
              <Link
                href="/shop"
                className="inline-block px-6 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
              >
                Explore Juttis
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-cream border border-beige p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige pb-3">
                  <div>
                    <p className="font-semibold text-base">{ord.order_number}</p>
                    <p className="text-xs text-charcoal/65">
                      Placed on {new Date(ord.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="px-2.5 py-1 bg-ivory border border-beige uppercase tracking-wider font-medium text-maroon">
                      {ord.order_status}
                    </span>
                    <span className="font-semibold text-sm">
                      ₹{ord.total_inr.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {ord.items?.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name} (Size {item.size}) × {item.quantity}
                      </span>
                      <span>₹{item.line_total_inr.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href={`/track-order?orderNumber=${encodeURIComponent(ord.order_number)}&contact=${encodeURIComponent(ord.customer_email)}`}
                    className="px-4 py-2 border border-charcoal text-xs uppercase tracking-[0.14em] hover:bg-charcoal hover:text-ivory transition-colors"
                  >
                    Track Order
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleReorder(ord)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.14em] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reorder
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {addresses.map((a) => (
              <div
                key={a.id}
                className="p-5 bg-cream border border-beige flex items-start justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-maroon" />
                    <span className="font-semibold uppercase text-xs tracking-wider">
                      {a.label}
                    </span>
                  </div>
                  <p>{a.full_name} · {a.phone}</p>
                  <p className="text-charcoal/80">
                    {a.house_flat}, {a.street_locality}
                    {a.landmark ? `, ${a.landmark}` : ""}
                  </p>
                  <p className="text-charcoal/80">
                    {a.city}, {a.state} — {a.pin_code}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete address"
                  onClick={async () => {
                    await fetch(`/api/account?addressId=${encodeURIComponent(a.id)}`, {
                      method: "DELETE",
                    });
                    void loadAccountData();
                  }}
                  className="text-charcoal/50 hover:text-maroon p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveAddress}
            className="lg:col-span-5 p-6 bg-cream border border-beige space-y-3"
          >
            <h2 className="editorial-heading text-2xl">Add New Address</h2>
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (Home / Work)"
              className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
            />
            <input
              type="tel"
              required
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="Mobile Number"
              className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
            />
            <input
              type="text"
              required
              value={addrHouse}
              onChange={(e) => setAddrHouse(e.target.value)}
              placeholder="House / Flat Number"
              className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
            />
            <input
              type="text"
              required
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="Street / Locality"
              className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="px-3 py-2 bg-ivory border border-beige text-xs"
              />
              <input
                type="text"
                required
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                placeholder="State"
                className="px-3 py-2 bg-ivory border border-beige text-xs"
              />
            </div>
            <input
              type="text"
              required
              pattern="\d{6}"
              value={addrPin}
              onChange={(e) => setAddrPin(e.target.value)}
              placeholder="6-digit PIN Code"
              className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
            />
            <button
              type="submit"
              className="w-full py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="text-sm text-charcoal/70">
              You have not submitted any product reviews yet.
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-5 bg-cream border border-beige space-y-1">
                <p className="font-medium text-sm">{r.product_name}</p>
                <p className="text-xs text-maroon uppercase">{r.status}</p>
                <p className="text-sm text-charcoal/85">{r.review_text}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "settings" && (
        <form
          onSubmit={handleUpdateSettings}
          className="max-w-md bg-cream border border-beige p-6 space-y-4"
        >
          <h2 className="editorial-heading text-2xl">Update Profile & Password</h2>
          <div>
            <label className="text-xs uppercase block pb-1">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-beige text-sm"
            />
          </div>
          <div>
            <label className="text-xs uppercase block pb-1">Mobile Number</label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-beige text-sm"
            />
          </div>
          <div>
            <label className="text-xs uppercase block pb-1">
              Current Password (required if changing password)
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-beige text-sm"
            />
          </div>
          <div>
            <label className="text-xs uppercase block pb-1">
              New Password (leave blank to keep current)
            </label>
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-beige text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}
