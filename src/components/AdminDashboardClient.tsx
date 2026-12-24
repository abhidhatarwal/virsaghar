"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Download,
  Globe,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Upload,
  Users,
} from "lucide-react";
import { ORDER_STATUSES, type Order, type ProductWithDetails, type SiteSettings } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

interface OverviewData {
  summary: {
    total_sales: number;
    total_orders: number;
    todays_orders: number;
    monthly_revenue: number;
    avg_order_value: number;
    pending_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
  };
  lowStock: {
    id: string;
    product_name: string;
    sku: string;
    colour_name: string;
    size: string;
    stock_quantity: number;
    low_stock_threshold: number;
  }[];
  bestsellingProducts: {
    id: string;
    name: string;
    selling_price_inr: number;
    units_sold: number;
    revenue_inr: number;
  }[];
  dailySales: { day: string; orders: number; revenue: number }[];
  revenueByCategory: { category_name: string; revenue_inr: number; units: number }[];
  ordersByStatus: { status: string; count: number }[];
}

export function AdminDashboardClient({
  initialUser,
}: {
  initialUser: AuthUser | null;
}) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<
    "overview" | "products" | "orders" | "customers" | "coupons" | "reviews" | "settings"
  >("overview");

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    {
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      total_orders: number;
      total_spent_inr: number;
      recent_order_at: string | null;
      is_active: number;
    }[]
  >([]);
  const [coupons, setCoupons] = useState<
    {
      id: string;
      code: string;
      description: string;
      discount_type: string;
      discount_value: number;
      min_order_inr: number;
      used_count: number;
      usage_limit: number | null;
      is_active: number;
    }[]
  >([]);
  const [reviews, setReviews] = useState<
    {
      id: string;
      product_name: string;
      customer_name: string;
      rating: number;
      review_text: string;
      status: string;
      admin_reply: string | null;
    }[]
  >([]);
  const [enquiries, setEnquiries] = useState<
    {
      id: string;
      name: string;
      email: string;
      phone: string;
      order_number: string | null;
      subject: string;
      message: string;
      status: string;
      created_at: string;
    }[]
  >([]);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [statusBanner, setStatusBanner] = useState("");

  // Order filters
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");

  // New Product Form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [npName, setNpName] = useState("");
  const [npSku, setNpSku] = useState("");
  const [npPrice, setNpPrice] = useState("2990");
  const [npOrigPrice, setNpOrigPrice] = useState("");
  const [npCategory, setNpCategory] = useState("");
  const [npShortDesc, setNpShortDesc] = useState("");
  const [npDesc, setNpDesc] = useState("");
  const [npColour, setNpColour] = useState("Maroon");
  const [npColourHex, setNpColourHex] = useState("#762F38");
  const [npImageUrl, setNpImageUrl] = useState("/images/demo/prod-maroon-phulkari.jpg");
  const [npBestseller, setNpBestseller] = useState(false);
  const [npNewArrival, setNpNewArrival] = useState(true);

  // New Coupon Form
  const [cpCode, setCpCode] = useState("");
  const [cpType, setCpType] = useState<"percentage" | "fixed">("percentage");
  const [cpValue, setCpValue] = useState("10");
  const [cpMinOrder, setCpMinOrder] = useState("1500");
  const [cpDesc, setCpDesc] = useState("");

  const loadAll = useCallback(async () => {
    const [ovRes, prRes, orRes, cuRes, cpRes, rvRes, enRes, stRes] =
      await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/products"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/customers"),
        fetch("/api/admin/coupons"),
        fetch("/api/admin/reviews"),
        fetch("/api/admin/enquiries"),
        fetch("/api/admin/settings"),
      ]);

    if (ovRes.ok) {
      setOverview((await ovRes.json()) as OverviewData);
    } else {
      const errBody = (await ovRes.json().catch(() => ({}))) as { error?: string };
      setStatusBanner(errBody.error || `Failed to load overview (${ovRes.status}).`);
    }
    if (prRes.ok) {
      const d = (await prRes.json()) as {
        products: ProductWithDetails[];
        categories: { id: string; name: string }[];
      };
      setProducts(d.products || []);
      setCategories(d.categories || []);
    }
    if (orRes.ok) {
      const d = (await orRes.json()) as { orders: Order[] };
      setOrders(d.orders || []);
    }
    if (cuRes.ok) {
      const d = (await cuRes.json()) as { customers: typeof customers };
      setCustomers(d.customers || []);
    }
    if (cpRes.ok) {
      const d = (await cpRes.json()) as { coupons: typeof coupons };
      setCoupons(d.coupons || []);
    }
    if (rvRes.ok) {
      const d = (await rvRes.json()) as { reviews: typeof reviews };
      setReviews(d.reviews || []);
    }
    if (enRes.ok) {
      const d = (await enRes.json()) as {
        enquiries: typeof enquiries;
        subscribers: unknown[];
      };
      setEnquiries(d.enquiries || []);
      setSubscribersCount((d.subscribers || []).length);
    }
    if (stRes.ok) {
      const d = (await stRes.json()) as { settings: SiteSettings };
      setSettings(d.settings);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab");
      if (
        t === "overview" ||
        t === "products" ||
        t === "orders" ||
        t === "customers" ||
        t === "coupons" ||
        t === "reviews" ||
        t === "settings"
      ) {
        setTab(t);
      }
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAll();
    }
  }, [user, loadAll]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const d = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !d.user) {
        setLoginError(d.error || "Invalid credentials.");
        return;
      }
      if (d.user.role !== "admin") {
        setLoginError("Access denied. Administrator role is required.");
        return;
      }
      setUser(d.user);
    } catch {
      setLoginError("Unable to reach server. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = (await res.json()) as { url?: string; error?: string };
    if (res.ok && d.url) {
      setNpImageUrl(d.url);
      setStatusBanner("Image uploaded successfully.");
    } else {
      setStatusBanner(d.error || "Upload failed.");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: npName,
        sku: npSku,
        selling_price_inr: Number(npPrice),
        original_price_inr: npOrigPrice ? Number(npOrigPrice) : null,
        category_id: npCategory || null,
        short_description: npShortDesc,
        description: npDesc || npShortDesc,
        is_bestseller: npBestseller,
        is_new_arrival: npNewArrival,
        images: [{ url: npImageUrl, view_type: "main", alt_text: npName }],
        variants: ["4", "5", "6", "7", "8", "9"].map((sz) => ({
          colour_name: npColour,
          colour_hex: npColourHex,
          size: sz,
          stock_quantity: 5,
        })),
      }),
    });
    if (res.ok) {
      setShowNewProduct(false);
      setNpName("");
      setNpSku("");
      setNpShortDesc("");
      setNpDesc("");
      setStatusBanner("Product created successfully.");
      void loadAll();
    } else {
      const d = (await res.json()) as { error?: string };
      setStatusBanner(d.error || "Could not create product.");
    }
  };

  const updateVariantStock = async (
    productId: string,
    variantId: string,
    stock_quantity: number
  ) => {
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variants: [{ id: variantId, stock_quantity }],
      }),
    });
    if (res.ok) {
      setStatusBanner("Inventory updated.");
      void loadAll();
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    payload: {
      order_status?: string;
      tracking_number?: string;
      shipping_partner?: string;
      note?: string;
    }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setStatusBanner("Order updated and status logged.");
      void loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setStatusBanner("Storefront content & business settings saved.");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center px-4">
        <div className="bg-cream border border-beige p-8 max-w-md w-full space-y-6">
          <div className="text-center space-y-1">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
              VIRSA GHAR · Restricted Access
            </p>
            <h1 className="editorial-heading text-3xl font-medium">
              Admin Dashboard Sign In
            </h1>
            {user && user.role !== "admin" && (
              <p className="text-xs text-maroon pt-1">
                Signed in as customer ({user.email}). Administrator privileges are required.
              </p>
            )}
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
            />
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 bg-ivory border border-beige text-sm"
            />
            {loginError && <p className="text-xs text-maroon">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.18em] transition-colors disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Enter Admin Console"}
            </button>
          </form>

          <div className="text-center text-xs text-charcoal/70 pt-2 border-t border-beige">
            <Link href="/" className="underline hover:text-maroon">
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter && o.order_status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {/* Admin Top Bar */}
      <header className="bg-charcoal text-ivory border-b border-gold/30 px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <p className="editorial-heading text-xl font-semibold tracking-[0.12em]">
              VIRSA GHAR ADMIN
            </p>
            <p className="text-[11px] text-ivory/70">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <Link
            href="/"
            className="px-3 py-1.5 border border-ivory/30 hover:border-gold transition-colors"
          >
            View Storefront ↗
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              setUser(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-maroon text-ivory"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Nav Tabs */}
        <nav className="flex flex-wrap gap-2 border-b border-beige pb-4 items-center">
          {[
            { id: "overview", label: "Overview & Analytics", icon: BarChart3 },
            { id: "products", label: "Products & Inventory", icon: Package },
            { id: "orders", label: "Orders", icon: ShoppingBag },
            { id: "customers", label: "Customers", icon: Users },
            { id: "coupons", label: "Coupons", icon: Tag },
            { id: "reviews", label: "Reviews & Enquiries", icon: MessageSquare },
            { id: "settings", label: "Store Settings", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.14em] border ${
                  tab === item.id
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-cream border-beige hover:border-maroon"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <Link
            href="/admin/website"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.14em] border bg-maroon text-ivory border-maroon hover:bg-maroon-dark transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Website</span>
          </Link>
        </nav>

        {statusBanner && (
          <div className="p-3 bg-cream border border-maroon text-xs text-maroon flex items-center justify-between">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner("")} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {/* 1. OVERVIEW */}
        {tab === "overview" && !overview && (
          <div className="p-8 bg-cream border border-beige text-sm text-charcoal/75">
            Loading store analytics & overview...
          </div>
        )}
        {tab === "overview" && overview && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="editorial-heading text-3xl font-medium">
                Performance & Reports
              </h1>
              <div className="flex gap-2">
                <a
                  href="/api/admin/export?type=orders"
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-charcoal text-xs uppercase tracking-[0.14em] hover:bg-charcoal hover:text-ivory"
                >
                  <Download className="w-3.5 h-3.5" /> Export Orders CSV
                </a>
                <a
                  href="/api/admin/export?type=inventory"
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-charcoal text-xs uppercase tracking-[0.14em] hover:bg-charcoal hover:text-ivory"
                >
                  <Download className="w-3.5 h-3.5" /> Export Inventory CSV
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  label: "Total Sales",
                  val: `₹${overview.summary.total_sales.toLocaleString("en-IN")}`,
                },
                { label: "Total Orders", val: overview.summary.total_orders },
                { label: "Today's Orders", val: overview.summary.todays_orders },
                {
                  label: "Monthly Revenue",
                  val: `₹${overview.summary.monthly_revenue.toLocaleString("en-IN")}`,
                },
                {
                  label: "Avg Order Value",
                  val: `₹${Math.round(overview.summary.avg_order_value).toLocaleString("en-IN")}`,
                },
                { label: "Pending Orders", val: overview.summary.pending_orders },
                { label: "Delivered Orders", val: overview.summary.delivered_orders },
                { label: "Cancelled Orders", val: overview.summary.cancelled_orders },
              ].map((kpi) => (
                <div key={kpi.label} className="p-5 bg-cream border border-beige">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal/65">
                    {kpi.label}
                  </p>
                  <p className="editorial-heading text-3xl font-semibold pt-1">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Sales Chart (14-Day Bar Chart) */}
            <div className="p-6 bg-cream border border-beige space-y-4">
              <h2 className="editorial-heading text-2xl font-medium">
                Recent Sales Performance (Last 14 Days)
              </h2>
              {overview.dailySales.length === 0 ? (
                <p className="text-xs text-charcoal/70">No order activity recorded yet.</p>
              ) : (
                <div className="flex items-end gap-3 h-44 pt-6 border-b border-beige overflow-x-auto">
                  {(() => {
                    const maxRev = Math.max(
                      1,
                      ...overview.dailySales.map((d) => d.revenue)
                    );
                    return overview.dailySales.map((d) => (
                      <div
                        key={d.day}
                        className="flex flex-col items-center gap-1 min-w-[60px]"
                      >
                        <span className="text-[10px] text-charcoal/75">
                          ₹{d.revenue.toLocaleString("en-IN")}
                        </span>
                        <div
                          className="w-8 bg-maroon transition-all"
                          style={{
                            height: `${Math.max(12, Math.round((d.revenue / maxRev) * 110))}px`,
                          }}
                        />
                        <span className="text-[10px] text-charcoal/60">{d.day.slice(5)}</span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Low Stock */}
              <div className="p-6 bg-cream border border-beige space-y-4">
                <div className="flex items-center gap-2 text-maroon">
                  <AlertTriangle className="w-4 h-4" />
                  <h2 className="editorial-heading text-2xl font-medium text-charcoal">
                    Low-Stock Variants ({overview.lowStock.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-beige uppercase text-charcoal/65">
                      <tr>
                        <th className="py-2">Product</th>
                        <th className="py-2">Colour / Size</th>
                        <th className="py-2 text-right">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-beige/60">
                      {overview.lowStock.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2 font-medium">{v.product_name}</td>
                          <td className="py-2">
                            {v.colour_name} · Size {v.size}
                          </td>
                          <td className="py-2 text-right font-semibold text-maroon">
                            {v.stock_quantity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Revenue by Category */}
              <div className="p-6 bg-cream border border-beige space-y-4">
                <h2 className="editorial-heading text-2xl font-medium">
                  Revenue by Category
                </h2>
                <div className="space-y-2.5 text-xs">
                  {overview.revenueByCategory.map((c) => (
                    <div
                      key={c.category_name}
                      className="flex items-center justify-between py-2 border-b border-beige/60"
                    >
                      <span>{c.category_name}</span>
                      <span>
                        {c.units} pair(s) ·{" "}
                        <strong>₹{c.revenue_inr.toLocaleString("en-IN")}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS & INVENTORY */}
        {tab === "products" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="editorial-heading text-3xl font-medium">
                Product & Variant Inventory ({products.length})
              </h1>
              <button
                type="button"
                onClick={() => setShowNewProduct((s) => !s)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] hover:bg-maroon"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>

            {showNewProduct && (
              <form
                onSubmit={handleCreateProduct}
                className="p-6 bg-cream border border-beige space-y-4"
              >
                <h2 className="editorial-heading text-2xl">Add New Jutti</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    required
                    placeholder="Product Name *"
                    value={npName}
                    onChange={(e) => setNpName(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige"
                  />
                  <input
                    required
                    placeholder="SKU (e.g. VG-NEW-009) *"
                    value={npSku}
                    onChange={(e) => setNpSku(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige uppercase"
                  />
                  <select
                    value={npCategory}
                    onChange={(e) => setNpCategory(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    placeholder="Selling Price INR *"
                    value={npPrice}
                    onChange={(e) => setNpPrice(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige"
                  />
                  <input
                    type="number"
                    placeholder="Original Price INR (Optional)"
                    value={npOrigPrice}
                    onChange={(e) => setNpOrigPrice(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige"
                  />
                  <div className="flex gap-2">
                    <input
                      placeholder="Primary Colour"
                      value={npColour}
                      onChange={(e) => setNpColour(e.target.value)}
                      className="flex-1 px-3 py-2 bg-ivory border border-beige"
                    />
                    <input
                      type="color"
                      value={npColourHex}
                      onChange={(e) => setNpColourHex(e.target.value)}
                      className="w-10 h-9 border border-beige"
                    />
                  </div>
                </div>
                <input
                  required
                  placeholder="Short Description *"
                  value={npShortDesc}
                  onChange={(e) => setNpShortDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Full Description"
                  value={npDesc}
                  onChange={(e) => setNpDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
                />
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 border border-beige bg-ivory">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(f);
                      }}
                    />
                  </label>
                  <span className="text-charcoal/70 truncate max-w-xs">{npImageUrl}</span>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={npBestseller}
                      onChange={(e) => setNpBestseller(e.target.checked)}
                    />
                    Bestseller
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={npNewArrival}
                      onChange={(e) => setNpNewArrival(e.target.checked)}
                    />
                    New Arrival
                  </label>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-maroon text-ivory text-xs uppercase tracking-[0.16em]"
                >
                  Save Product
                </button>
              </form>
            )}

            <div className="space-y-4">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="p-5 bg-cream border border-beige space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={p.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg"}
                        alt={p.name}
                        className="w-14 h-16 object-cover border border-beige"
                      />
                      <div>
                        <p className="editorial-heading text-2xl font-medium">
                          {p.name}
                        </p>
                        <p className="text-xs text-charcoal/70">
                          SKU: {p.sku} · ₹{p.selling_price_inr.toLocaleString("en-IN")} ·
                          Total Stock: <strong>{p.total_stock}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/products/${p.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ is_available: !p.is_available }),
                          });
                          void loadAll();
                        }}
                        className={`px-3 py-1.5 border ${
                          p.is_available
                            ? "border-maroon text-maroon bg-ivory"
                            : "border-beige text-charcoal/50"
                        }`}
                      >
                        {p.is_available ? "Active" : "Archived"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/products/${p.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ is_bestseller: !p.is_bestseller }),
                          });
                          void loadAll();
                        }}
                        className="px-3 py-1.5 border border-beige bg-ivory"
                      >
                        {p.is_bestseller ? "★ Bestseller" : "Mark Bestseller"}
                      </button>
                    </div>
                  </div>

                  {/* Per-size stock editor */}
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2 border-t border-beige">
                    {p.variants.map((v) => (
                      <div key={v.id} className="bg-ivory border border-beige p-2 text-xs">
                        <span className="block text-[10px] text-charcoal/65">
                          Size {v.size}
                        </span>
                        <input
                          type="number"
                          min={0}
                          defaultValue={v.stock_quantity}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== v.stock_quantity) {
                              void updateVariantStock(p.id, v.id, val);
                            }
                          }}
                          className="w-full mt-1 px-1.5 py-1 border border-beige bg-cream text-xs font-semibold"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. ORDERS */}
        {tab === "orders" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="editorial-heading text-3xl font-medium">
                Orders ({filteredOrders.length})
              </h1>
              <div className="flex flex-wrap gap-2 text-xs">
                <input
                  type="search"
                  placeholder="Search Order # or Customer"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="px-3 py-2 bg-cream border border-beige"
                />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-cream border border-beige"
                >
                  <option value="">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="p-6 bg-cream border border-beige space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige pb-3">
                    <div>
                      <p className="font-semibold text-base">{ord.order_number}</p>
                      <p className="text-xs text-charcoal/70">
                        {ord.customer_name} · {ord.customer_email} · {ord.customer_phone}
                      </p>
                      <p className="text-xs text-charcoal/65">
                        {ord.shipping_address.city}, {ord.shipping_address.state} —{" "}
                        {ord.shipping_address.pin_code}
                      </p>
                    </div>
                    <div className="text-right text-xs space-y-1">
                      <p className="font-semibold text-base">
                        ₹{ord.total_inr.toLocaleString("en-IN")}
                      </p>
                      <p className="uppercase text-charcoal/70">
                        {ord.payment_method} ({ord.payment_status})
                      </p>
                    </div>
                  </div>

                  <div className="text-xs space-y-1">
                    {ord.items?.map((item) => (
                      <p key={item.id}>
                        • {item.product_name} ({item.colour_name}, Size {item.size}) ×{" "}
                        {item.quantity} — ₹{item.line_total_inr.toLocaleString("en-IN")}
                      </p>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-beige text-xs">
                    <select
                      value={ord.order_status}
                      onChange={(e) =>
                        void handleOrderUpdate(ord.id, { order_status: e.target.value })
                      }
                      className="px-3 py-1.5 bg-ivory border border-beige font-medium"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Tracking AWB #"
                      defaultValue={ord.tracking_number || ""}
                      onBlur={(e) => {
                        if (e.target.value !== (ord.tracking_number || "")) {
                          void handleOrderUpdate(ord.id, {
                            tracking_number: e.target.value,
                            shipping_partner: "Shiprocket",
                          });
                        }
                      }}
                      className="px-3 py-1.5 bg-ivory border border-beige"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. CUSTOMERS */}
        {tab === "customers" && (
          <div className="space-y-4">
            <h1 className="editorial-heading text-3xl font-medium">
              Registered Customers ({customers.length})
            </h1>
            <div className="overflow-x-auto bg-cream border border-beige">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-beige uppercase text-charcoal/65">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Orders</th>
                    <th className="p-3">Total Spent</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3 font-medium">{c.full_name}</td>
                      <td className="p-3">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </td>
                      <td className="p-3">{c.total_orders}</td>
                      <td className="p-3 font-semibold">
                        ₹{c.total_spent_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="p-3">{c.is_active ? "Active" : "Disabled"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. COUPONS */}
        {tab === "coupons" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/coupons", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    code: cpCode,
                    discount_type: cpType,
                    discount_value: Number(cpValue),
                    min_order_inr: Number(cpMinOrder),
                    description: cpDesc,
                  }),
                });
                if (res.ok) {
                  setCpCode("");
                  setCpDesc("");
                  setStatusBanner("Coupon created.");
                  void loadAll();
                }
              }}
              className="lg:col-span-4 p-6 bg-cream border border-beige space-y-3 h-fit"
            >
              <h2 className="editorial-heading text-2xl">Create Coupon</h2>
              <input
                required
                placeholder="Code (e.g. FESTIVE15)"
                value={cpCode}
                onChange={(e) => setCpCode(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-beige text-xs uppercase"
              />
              <select
                value={cpType}
                onChange={(e) => setCpType(e.target.value as "percentage" | "fixed")}
                className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
              <input
                required
                type="number"
                placeholder="Discount Value"
                value={cpValue}
                onChange={(e) => setCpValue(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
              />
              <input
                type="number"
                placeholder="Minimum Order INR"
                value={cpMinOrder}
                onChange={(e) => setCpMinOrder(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
              />
              <input
                placeholder="Description"
                value={cpDesc}
                onChange={(e) => setCpDesc(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-beige text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
              >
                Create Coupon
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-4 bg-cream border border-beige flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-sm">{c.code}</p>
                    <p className="text-charcoal/70">{c.description}</p>
                    <p className="text-charcoal/60 pt-0.5">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% off`
                        : `₹${c.discount_value} off`}{" "}
                      · Min ₹{c.min_order_inr} · Used {c.used_count} times
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/coupons", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
                        });
                        void loadAll();
                      }}
                      className="px-3 py-1.5 border border-beige bg-ivory"
                    >
                      {c.is_active ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/coupons?id=${c.id}`, {
                          method: "DELETE",
                        });
                        void loadAll();
                      }}
                      className="px-3 py-1.5 border border-maroon text-maroon"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. REVIEWS & ENQUIRIES */}
        {tab === "reviews" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h2 className="editorial-heading text-2xl font-medium">
                Customer Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="p-6 bg-cream border border-beige text-xs text-charcoal/70">
                  No customer reviews submitted yet. Only verified buyers can submit reviews.
                </p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="p-4 bg-cream border border-beige space-y-2 text-xs">
                    <div className="flex justify-between">
                      <strong>
                        {r.customer_name} · {r.product_name} ({r.rating}/5)
                      </strong>
                      <span className="uppercase text-maroon">{r.status}</span>
                    </div>
                    <p>{r.review_text}</p>
                    <div className="flex gap-2">
                      {["approved", "rejected", "hidden"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/reviews", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: r.id, status: st }),
                            });
                            void loadAll();
                          }}
                          className="px-2.5 py-1 border border-beige bg-ivory uppercase"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="editorial-heading text-2xl font-medium">
                  Contact Enquiries ({enquiries.length})
                </h2>
                <span className="text-xs text-charcoal/70">
                  Newsletter Subscribers: <strong>{subscribersCount}</strong>
                </span>
              </div>
              {enquiries.length === 0 ? (
                <p className="p-6 bg-cream border border-beige text-xs text-charcoal/70">
                  No contact enquiries yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <div key={enq.id} className="p-4 bg-cream border border-beige space-y-2 text-xs">
                    <div className="flex justify-between">
                      <strong>
                        {enq.name} ({enq.email} · {enq.phone})
                      </strong>
                      <select
                        value={enq.status}
                        onChange={async (e) => {
                          await fetch("/api/admin/enquiries", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: enq.id, status: e.target.value }),
                          });
                          void loadAll();
                        }}
                        className="px-2 py-1 bg-ivory border border-beige"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                    <p className="font-medium">{enq.subject}</p>
                    <p className="text-charcoal/80">{enq.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 7. STORE SETTINGS (Operations, Policies & Size Chart) */}
        {tab === "settings" && settings && (
          <form onSubmit={handleSaveSettings} className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-maroon" />
                <div>
                  <h1 className="editorial-heading text-3xl font-medium">
                    Store Settings
                  </h1>
                  <p className="text-xs text-charcoal/70">
                    Business operations, shipping rules, COD, tax, size chart, and store policies.{" "}
                    <Link href="/admin/website" className="text-maroon underline">
                      Open Website Content Editor →
                    </Link>
                  </p>
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-maroon text-ivory text-xs uppercase tracking-[0.18em]"
              >
                Save Store Settings
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Brand Identity & Contact */}
              <div className="p-6 bg-cream border border-beige space-y-3 text-xs">
                <h2 className="editorial-heading text-2xl">Brand &amp; Contact Details</h2>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Brand Name</span>
                    <input
                      value={settings.brand_name}
                      onChange={(e) =>
                        setSettings({ ...settings, brand_name: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Punjabi Brand Name</span>
                    <input
                      value={settings.brand_name_punjabi}
                      onChange={(e) =>
                        setSettings({ ...settings, brand_name_punjabi: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Brand Tagline</span>
                    <input
                      value={settings.tagline}
                      onChange={(e) =>
                        setSettings({ ...settings, tagline: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Logo URL</span>
                    <input
                      value={settings.logo_url}
                      onChange={(e) =>
                        setSettings({ ...settings, logo_url: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="block pb-1">Support Email</span>
                  <input
                    value={settings.support_email}
                    onChange={(e) =>
                      setSettings({ ...settings, support_email: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-ivory border border-beige"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">WhatsApp Number</span>
                    <input
                      value={settings.whatsapp_number}
                      onChange={(e) =>
                        setSettings({ ...settings, whatsapp_number: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Instagram URL</span>
                    <input
                      value={settings.instagram_url}
                      onChange={(e) =>
                        setSettings({ ...settings, instagram_url: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="block pb-1">Business Address</span>
                  <input
                    value={settings.business_address}
                    onChange={(e) =>
                      setSettings({ ...settings, business_address: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-ivory border border-beige"
                  />
                </label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.show_business_address}
                      onChange={(e) =>
                        setSettings({ ...settings, show_business_address: e.target.checked })
                      }
                    />
                    <span>Show address on site</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.show_gst_details}
                      onChange={(e) =>
                        setSettings({ ...settings, show_gst_details: e.target.checked })
                      }
                    />
                    <span>Show GSTIN</span>
                  </label>
                </div>
                <label className="block">
                  <span className="block pb-1">GSTIN Number</span>
                  <input
                    value={settings.gst_number}
                    onChange={(e) =>
                      setSettings({ ...settings, gst_number: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-ivory border border-beige"
                  />
                </label>
              </div>

              {/* Shipping, COD & Tax Rules */}
              <div className="p-6 bg-cream border border-beige space-y-3 text-xs">
                <h2 className="editorial-heading text-2xl">Shipping, COD &amp; Returns</h2>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Standard Shipping (₹)</span>
                    <input
                      type="number"
                      value={settings.standard_shipping_inr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          standard_shipping_inr: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Express Shipping (₹)</span>
                    <input
                      type="number"
                      value={settings.express_shipping_inr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          express_shipping_inr: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Standard Delivery Estimate</span>
                    <input
                      value={settings.delivery_estimate_standard}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          delivery_estimate_standard: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Express Delivery Estimate</span>
                    <input
                      value={settings.delivery_estimate_express}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          delivery_estimate_express: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Free Shipping Threshold (₹)</span>
                    <input
                      type="number"
                      value={settings.free_shipping_threshold_inr ?? ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          free_shipping_threshold_inr: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">COD Fee (₹)</span>
                    <input
                      type="number"
                      value={settings.cod_fee_inr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          cod_fee_inr: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.cod_enabled}
                      onChange={(e) =>
                        setSettings({ ...settings, cod_enabled: e.target.checked })
                      }
                    />
                    <span>Enable Cash on Delivery (COD)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.tax_included_in_price}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          tax_included_in_price: e.target.checked,
                        })
                      }
                    />
                    <span>Prices inclusive of taxes</span>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block pb-1">Return Window (Days)</span>
                    <input
                      type="number"
                      value={settings.return_window_days}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          return_window_days: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1">Currency Code</span>
                    <input
                      value={settings.currency}
                      onChange={(e) =>
                        setSettings({ ...settings, currency: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="block pb-1">Exchange Conditions Summary</span>
                  <textarea
                    rows={2}
                    value={settings.exchange_conditions}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        exchange_conditions: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-ivory border border-beige"
                  />
                </label>
              </div>

              {/* Size Chart Editor */}
              <div className="p-6 bg-cream border border-beige space-y-3 text-xs md:col-span-2">
                <h2 className="editorial-heading text-2xl">Footwear Size Conversion Chart</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {settings.size_chart.map((row, idx) => (
                    <div key={row.in_size} className="p-3 bg-ivory border border-beige space-y-1.5">
                      <p className="font-semibold text-maroon">Indian Size {row.in_size}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          value={row.uk_size}
                          onChange={(e) => {
                            const next = [...settings.size_chart];
                            next[idx] = { ...row, uk_size: e.target.value };
                            setSettings({ ...settings, size_chart: next });
                          }}
                          placeholder="UK"
                          className="px-2 py-1 border border-beige"
                        />
                        <input
                          value={row.eu_size}
                          onChange={(e) => {
                            const next = [...settings.size_chart];
                            next[idx] = { ...row, eu_size: e.target.value };
                            setSettings({ ...settings, size_chart: next });
                          }}
                          placeholder="EU"
                          className="px-2 py-1 border border-beige"
                        />
                      </div>
                      <input
                        value={row.foot_length_cm}
                        onChange={(e) => {
                          const next = [...settings.size_chart];
                          next[idx] = { ...row, foot_length_cm: e.target.value };
                          setSettings({ ...settings, size_chart: next });
                        }}
                        placeholder="Foot Length (cm)"
                        className="w-full px-2 py-1 border border-beige"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* All 6 Store Policies */}
              <div className="p-6 bg-cream border border-beige space-y-4 text-xs md:col-span-2">
                <h2 className="editorial-heading text-2xl">Store Legal &amp; Policy Documents</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="block pb-1 font-medium">Shipping Policy</span>
                    <textarea
                      rows={5}
                      value={settings.policies.shipping}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, shipping: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1 font-medium">Return &amp; Exchange Policy</span>
                    <textarea
                      rows={5}
                      value={settings.policies.returns}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, returns: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1 font-medium">Refund Policy</span>
                    <textarea
                      rows={5}
                      value={settings.policies.refund}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, refund: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1 font-medium">Cancellation Policy</span>
                    <textarea
                      rows={5}
                      value={settings.policies.cancellation}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, cancellation: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1 font-medium">Privacy Policy</span>
                    <textarea
                      rows={5}
                      value={settings.policies.privacy}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, privacy: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                  <label className="block">
                    <span className="block pb-1 font-medium">Terms &amp; Conditions</span>
                    <textarea
                      rows={5}
                      value={settings.policies.terms}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          policies: { ...settings.policies, terms: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-ivory border border-beige"
                    />
                  </label>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
