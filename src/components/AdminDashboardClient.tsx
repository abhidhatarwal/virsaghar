"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Check,
  Download,
  Globe,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  ORDER_STATUSES,
  type Order,
  type ProductWithDetails,
  type SiteSettings,
  type StaffCapability,
} from "@/lib/types";
import { DEPARTMENT_CONFIG, isStaffAccount, userHasCapability } from "@/lib/departments";
import type { AuthUser } from "./StoreProvider";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";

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

type AdminTab =
  | "overview"
  | "analytics"
  | "products"
  | "orders"
  | "customers"
  | "coupons"
  | "reviews"
  | "settings";

const ADMIN_NAV: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  reqCap?: StaffCapability;
}[] = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "analytics", label: "Site Analytics", icon: Activity, reqCap: "analytics" },
  { id: "products", label: "Products & Stock", icon: Package, reqCap: "products" },
  { id: "orders", label: "Orders", icon: ShoppingBag, reqCap: "orders_read" },
  { id: "customers", label: "Customers", icon: Users, reqCap: "customers" },
  { id: "coupons", label: "Coupons", icon: Tag, reqCap: "coupons" },
  { id: "reviews", label: "Reviews & Inbox", icon: MessageSquare, reqCap: "reviews" },
  { id: "settings", label: "Store Settings", icon: Settings, reqCap: "settings" },
];

const inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";
const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";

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

  const [tab, setTab] = useState<AdminTab>("overview");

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
  const [savingSettings, setSavingSettings] = useState(false);

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");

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
        t === "analytics" ||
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

  const isStaff = isStaffAccount(user);
  const visibleNav = ADMIN_NAV.filter((item) => {
    if (!item.reqCap) return true;
    if (item.id === "reviews") {
      return userHasCapability(user, "reviews") || userHasCapability(user, "enquiries");
    }
    return userHasCapability(user, item.reqCap);
  });

  useEffect(() => {
    if (isStaff) {
      void loadAll();
    }
  }, [isStaff, loadAll]);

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
      if (!isStaffAccount(d.user)) {
        setLoginError("Access denied. Co-Founder or department staff account is required.");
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
      setStatusBanner("Order updated.");
      void loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setStatusBanner("Store settings saved cleanly.");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  if (!user || !isStaff) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center px-4">
        <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-8 sm:p-10 max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/images/virsa-ghar-logo.png"
              alt="VIRSA GHAR"
              className="h-12 w-12 object-contain mx-auto"
            />
            <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
              VIRSA GHAR · Console
            </p>
            <h1 className="editorial-heading text-3xl font-medium text-charcoal">
              Admin &amp; Staff Sign In
            </h1>
            {user && !isStaff && (
              <p className="text-xs text-maroon pt-1">
                Signed in as customer ({user.email}). Staff or Co-Founder privileges are required.
              </p>
            )}
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 block">
                Email Address
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="abhi@virsaghar.shop"
                className={inputCls}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 block">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-maroon">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-lg bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <div className="text-center text-xs text-neutral-500 pt-3 border-t border-neutral-100">
            <Link href="/" className="hover:text-maroon transition-colors">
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
    <div className="min-h-screen bg-[#FAF8F4] text-charcoal">
      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={settings?.logo_url || "/images/virsa-ghar-logo.png"}
              alt="VIRSA GHAR"
              className="h-9 w-9 object-contain"
            />
            <div>
              <p className="editorial-heading text-lg font-semibold tracking-[0.1em] leading-none">
                VIRSA GHAR
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {user.email} · {DEPARTMENT_CONFIG[user.department || "executive"]?.shortName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-charcoal text-ivory hover:bg-maroon font-medium transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team Portal</span>
            </Link>
            {userHasCapability(user, "website") && (
              <Link
                href="/admin/website"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-maroon/8 text-maroon hover:bg-maroon hover:text-ivory font-medium transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Website Editor</span>
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
            >
              <span>Storefront</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                setUser(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 text-neutral-600 hover:text-maroon hover:border-maroon/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Mobile Pill Navigation */}
        <nav className="flex lg:hidden gap-2 overflow-x-auto pb-4 mb-4 border-b border-neutral-200/80">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? "bg-charcoal text-ivory"
                    : "bg-white border border-neutral-200 text-neutral-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          {userHasCapability(user, "website") && (
            <Link
              href="/admin/website"
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-maroon text-ivory"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website</span>
            </Link>
          )}
          <Link
            href="/portal"
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-charcoal text-ivory"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Team Portal</span>
          </Link>
        </nav>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Minimal Sidebar */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-1.5 sticky top-24">
            <div className={`${cardCls} p-2 space-y-1`}>
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      active
                        ? "bg-charcoal text-ivory shadow-xs"
                        : "text-neutral-600 hover:bg-neutral-100/80 hover:text-charcoal"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {userHasCapability(user, "website") && (
                <div className="pt-2 mt-2 border-t border-neutral-100">
                  <Link
                    href="/admin/website"
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium bg-maroon/10 text-maroon hover:bg-maroon hover:text-ivory transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <Globe className="w-4 h-4" />
                      <span>Website Content</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="lg:col-span-9 space-y-6">
            {statusBanner && (
              <div className="px-4 py-3 rounded-xl bg-white border border-maroon/30 text-xs text-maroon flex items-center justify-between shadow-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  {statusBanner}
                </span>
                <button
                  type="button"
                  onClick={() => setStatusBanner("")}
                  className="p-1 text-neutral-400 hover:text-charcoal"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 1B. SITE ANALYTICS */}
            {tab === "analytics" && <AdminAnalyticsTab />}

            {/* 1. OVERVIEW */}
            {tab === "overview" && !overview && (
              <div className={`${cardCls} p-10 text-center text-sm text-neutral-500`}>
                Loading store metrics...
              </div>
            )}
            {tab === "overview" && overview && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Performance
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Store Overview
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="/api/admin/export?type=orders"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Orders CSV
                    </a>
                    <a
                      href="/api/admin/export?type=inventory"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Inventory CSV
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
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
                    { label: "Pending", val: overview.summary.pending_orders },
                    { label: "Delivered", val: overview.summary.delivered_orders },
                    { label: "Cancelled", val: overview.summary.cancelled_orders },
                  ].map((kpi) => (
                    <div key={kpi.label} className={`${cardCls} p-4 sm:p-5`}>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                        {kpi.label}
                      </p>
                      <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Daily Sales */}
                <div className={`${cardCls} p-6 space-y-4`}>
                  <h2 className="editorial-heading text-2xl font-medium">
                    14-Day Sales Activity
                  </h2>
                  {overview.dailySales.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-6">
                      No confirmed order activity recorded in the last 14 days yet.
                    </p>
                  ) : (
                    <div className="flex items-end gap-3 h-44 pt-6 border-b border-neutral-100 overflow-x-auto">
                      {(() => {
                        const maxRev = Math.max(
                          1,
                          ...overview.dailySales.map((d) => d.revenue)
                        );
                        return overview.dailySales.map((d) => (
                          <div
                            key={d.day}
                            className="flex flex-col items-center gap-1.5 min-w-[58px]"
                          >
                            <span className="text-[10px] text-neutral-500 tabular-nums">
                              ₹{d.revenue.toLocaleString("en-IN")}
                            </span>
                            <div
                              className="w-7 rounded-t-md bg-maroon/90 hover:bg-maroon transition-all"
                              style={{
                                height: `${Math.max(12, Math.round((d.revenue / maxRev) * 110))}px`,
                              }}
                            />
                            <span className="text-[10px] text-neutral-400">
                              {d.day.slice(5)}
                            </span>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Low-Stock Variants
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-medium">
                        <AlertTriangle className="w-3 h-3" /> {overview.lowStock.length}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="border-b border-neutral-100 text-[10px] uppercase tracking-wider text-neutral-500">
                          <tr>
                            <th className="py-2.5">Product</th>
                            <th className="py-2.5">Variant</th>
                            <th className="py-2.5 text-right">Stock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {overview.lowStock.map((v) => (
                            <tr key={v.id} className="hover:bg-neutral-50/60">
                              <td className="py-2.5 font-medium">{v.product_name}</td>
                              <td className="py-2.5 text-neutral-500">
                                {v.colour_name} · Size {v.size}
                              </td>
                              <td className="py-2.5 text-right font-semibold text-maroon tabular-nums">
                                {v.stock_quantity}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h2 className="editorial-heading text-2xl font-medium">
                      Revenue by Category
                    </h2>
                    <div className="divide-y divide-neutral-100 text-xs">
                      {overview.revenueByCategory.map((c) => (
                        <div
                          key={c.category_name}
                          className="flex items-center justify-between py-3"
                        >
                          <span className="text-neutral-700">{c.category_name}</span>
                          <span className="tabular-nums">
                            <span className="text-neutral-400 mr-2">{c.units} pair(s)</span>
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
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Catalogue
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Products &amp; Inventory ({products.length})
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewProduct((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] font-medium hover:bg-maroon transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showNewProduct ? "Close Form" : "Add Product"}</span>
                  </button>
                </div>

                {showNewProduct && (
                  <form
                    onSubmit={handleCreateProduct}
                    className={`${cardCls} p-6 space-y-4`}
                  >
                    <h2 className="editorial-heading text-2xl font-medium">
                      New Jutti Listing
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <input
                        required
                        placeholder="Product Name *"
                        value={npName}
                        onChange={(e) => setNpName(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="SKU (e.g. VG-NEW-009) *"
                        value={npSku}
                        onChange={(e) => setNpSku(e.target.value)}
                        className={`${inputCls} uppercase`}
                      />
                      <select
                        value={npCategory}
                        onChange={(e) => setNpCategory(e.target.value)}
                        className={inputCls}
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
                        placeholder="Selling Price ₹ *"
                        value={npPrice}
                        onChange={(e) => setNpPrice(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="number"
                        placeholder="Original Price ₹ (Optional)"
                        value={npOrigPrice}
                        onChange={(e) => setNpOrigPrice(e.target.value)}
                        className={inputCls}
                      />
                      <div className="flex gap-2">
                        <input
                          placeholder="Primary Colour"
                          value={npColour}
                          onChange={(e) => setNpColour(e.target.value)}
                          className={inputCls}
                        />
                        <input
                          type="color"
                          value={npColourHex}
                          onChange={(e) => setNpColourHex(e.target.value)}
                          className="w-11 h-10 rounded-lg border border-neutral-200 cursor-pointer shrink-0"
                        />
                      </div>
                    </div>
                    <input
                      required
                      placeholder="Short Description *"
                      value={npShortDesc}
                      onChange={(e) => setNpShortDesc(e.target.value)}
                      className={inputCls}
                    />
                    <textarea
                      rows={2}
                      placeholder="Full Description"
                      value={npDesc}
                      onChange={(e) => setNpDesc(e.target.value)}
                      className={inputCls}
                    />
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer px-3.5 py-2 rounded-lg border border-neutral-200 bg-[#FAF8F4] hover:border-maroon">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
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
                      <span className="text-neutral-500 truncate max-w-xs">{npImageUrl}</span>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={npBestseller}
                          onChange={(e) => setNpBestseller(e.target.checked)}
                          className="accent-maroon"
                        />
                        Bestseller
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={npNewArrival}
                          onChange={(e) => setNpNewArrival(e.target.checked)}
                          className="accent-maroon"
                        />
                        New Arrival
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg bg-maroon text-ivory text-xs uppercase tracking-[0.16em] font-medium hover:bg-maroon-dark"
                    >
                      Save Product
                    </button>
                  </form>
                )}

                <div className="space-y-4">
                  {products.map((p) => (
                    <div key={p.id} className={`${cardCls} p-5 space-y-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <img
                            src={p.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg"}
                            alt={p.name}
                            className="w-14 h-16 rounded-lg object-cover border border-neutral-200"
                          />
                          <div>
                            <p className="editorial-heading text-2xl font-medium">
                              {p.name}
                            </p>
                            <p className="text-xs text-neutral-500">
                              SKU {p.sku} · ₹{p.selling_price_inr.toLocaleString("en-IN")} ·
                              Total Stock: <strong className="text-charcoal">{p.total_stock}</strong>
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
                            className={`px-3 py-1.5 rounded-full font-medium border transition-colors ${
                              p.is_available
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-neutral-200 bg-neutral-100 text-neutral-500"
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
                            className={`px-3 py-1.5 rounded-full font-medium border transition-colors ${
                              p.is_bestseller
                                ? "border-gold/50 bg-amber-50 text-amber-900"
                                : "border-neutral-200 bg-white text-neutral-600"
                            }`}
                          >
                            {p.is_bestseller ? "★ Bestseller" : "Set Bestseller"}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-3 border-t border-neutral-100">
                        {p.variants.map((v) => (
                          <div
                            key={v.id}
                            className="rounded-lg bg-[#FAF8F4] border border-neutral-200/80 p-2 text-xs"
                          >
                            <span className="block text-[10px] text-neutral-500">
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
                              className="w-full mt-1 px-2 py-1 rounded border border-neutral-200 bg-white text-xs font-semibold tabular-nums focus:border-maroon focus:outline-none"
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
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Fulfilment
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Orders ({filteredOrders.length})
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2.5 text-xs">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        placeholder="Order # or customer"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="pl-8 pr-3 py-2 rounded-lg bg-white border border-neutral-200 focus:border-maroon focus:outline-none"
                      />
                    </div>
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-white border border-neutral-200 focus:border-maroon focus:outline-none"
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

                {filteredOrders.length === 0 ? (
                  <div className={`${cardCls} p-12 text-center space-y-2`}>
                    <ShoppingBag className="w-6 h-6 text-neutral-300 mx-auto" />
                    <p className="editorial-heading text-2xl text-charcoal">
                      No Orders Found
                    </p>
                    <p className="text-xs text-neutral-500">
                      Customer orders placed on the storefront will appear here in real time.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((ord) => (
                      <div key={ord.id} className={`${cardCls} p-6 space-y-4`}>
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-base tracking-tight">
                              {ord.order_number}
                            </p>
                            <p className="text-xs text-neutral-600">
                              {ord.customer_name} · {ord.customer_email} · {ord.customer_phone}
                            </p>
                            <p className="text-xs text-neutral-400">
                              {ord.shipping_address.city}, {ord.shipping_address.state} —{" "}
                              {ord.shipping_address.pin_code}
                            </p>
                          </div>
                          <div className="text-right text-xs space-y-1">
                            <p className="font-semibold text-base tabular-nums">
                              ₹{ord.total_inr.toLocaleString("en-IN")}
                            </p>
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 uppercase text-[10px] font-medium">
                              {ord.payment_method} · {ord.payment_status}
                            </span>
                          </div>
                        </div>

                        <div className="text-xs space-y-1 text-neutral-700">
                          {ord.items?.map((item) => (
                            <p key={item.id}>
                              • {item.product_name} ({item.colour_name}, Size {item.size}) ×{" "}
                              {item.quantity} — ₹{item.line_total_inr.toLocaleString("en-IN")}
                            </p>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-neutral-100 text-xs">
                          <select
                            value={ord.order_status}
                            onChange={(e) =>
                              void handleOrderUpdate(ord.id, { order_status: e.target.value })
                            }
                            className="px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200 font-medium focus:border-maroon focus:outline-none"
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
                            className="px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200 focus:border-maroon focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. CUSTOMERS */}
            {tab === "customers" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Directory
                  </p>
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                    Customers ({customers.length})
                  </h1>
                </div>
                <div className={`${cardCls} overflow-hidden`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-neutral-100 bg-neutral-50/70 text-[10px] uppercase tracking-wider text-neutral-500">
                        <tr>
                          <th className="p-4">Customer</th>
                          <th className="p-4">Contact</th>
                          <th className="p-4">Orders</th>
                          <th className="p-4">Total Spent</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {customers.map((c) => (
                          <tr key={c.id} className="hover:bg-neutral-50/60">
                            <td className="p-4 font-medium">{c.full_name}</td>
                            <td className="p-4 text-neutral-600">
                              {c.email}
                              {c.phone ? ` · ${c.phone}` : ""}
                            </td>
                            <td className="p-4 tabular-nums">{c.total_orders}</td>
                            <td className="p-4 font-semibold tabular-nums">
                              ₹{c.total_spent_inr.toLocaleString("en-IN")}
                            </td>
                            <td className="p-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                                  c.is_active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-neutral-100 text-neutral-500"
                                }`}
                              >
                                {c.is_active ? "Active" : "Disabled"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. COUPONS */}
            {tab === "coupons" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Promotions
                  </p>
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                    Discount Coupons ({coupons.length})
                  </h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                    className={`lg:col-span-5 ${cardCls} p-6 space-y-3.5`}
                  >
                    <h2 className="editorial-heading text-2xl font-medium">
                      Create Coupon
                    </h2>
                    <input
                      required
                      placeholder="Code (e.g. FESTIVE15)"
                      value={cpCode}
                      onChange={(e) => setCpCode(e.target.value)}
                      className={`${inputCls} uppercase`}
                    />
                    <select
                      value={cpType}
                      onChange={(e) =>
                        setCpType(e.target.value as "percentage" | "fixed")
                      }
                      className={inputCls}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        required
                        type="number"
                        placeholder="Value"
                        value={cpValue}
                        onChange={(e) => setCpValue(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="number"
                        placeholder="Min Order ₹"
                        value={cpMinOrder}
                        onChange={(e) => setCpMinOrder(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <input
                      placeholder="Description"
                      value={cpDesc}
                      onChange={(e) => setCpDesc(e.target.value)}
                      className={inputCls}
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-lg bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] font-medium hover:bg-maroon transition-colors"
                    >
                      Create Coupon
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    {coupons.map((c) => (
                      <div
                        key={c.id}
                        className={`${cardCls} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs`}
                      >
                        <div>
                          <p className="font-semibold text-sm tracking-wide">{c.code}</p>
                          <p className="text-neutral-600">{c.description}</p>
                          <p className="text-neutral-400 pt-1">
                            {c.discount_type === "percentage"
                              ? `${c.discount_value}% off`
                              : `₹${c.discount_value} off`}{" "}
                            · Min ₹{c.min_order_inr} · Used {c.used_count} times
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch("/api/admin/coupons", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: c.id,
                                  is_active: !c.is_active,
                                }),
                              });
                              void loadAll();
                            }}
                            className={`px-3 py-1.5 rounded-full font-medium border ${
                              c.is_active
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-neutral-200 bg-neutral-100 text-neutral-500"
                            }`}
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
                            className="p-2 rounded-lg text-neutral-400 hover:text-maroon hover:bg-red-50 transition-colors"
                            aria-label="Delete coupon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 6. REVIEWS & ENQUIRIES */}
            {tab === "reviews" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Community
                  </p>
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                    Reviews &amp; Inbox
                  </h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h2 className="editorial-heading text-2xl font-medium">
                      Reviews ({reviews.length})
                    </h2>
                    {reviews.length === 0 ? (
                      <div className={`${cardCls} p-6 text-xs text-neutral-500`}>
                        No customer reviews submitted yet.
                      </div>
                    ) : (
                      reviews.map((r) => (
                        <div key={r.id} className={`${cardCls} p-4 space-y-2 text-xs`}>
                          <div className="flex justify-between">
                            <strong>
                              {r.customer_name} · {r.product_name} ({r.rating}/5)
                            </strong>
                            <span className="uppercase text-maroon font-medium">
                              {r.status}
                            </span>
                          </div>
                          <p className="text-neutral-700">{r.review_text}</p>
                          <div className="flex gap-2 pt-1">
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
                                className="px-2.5 py-1 rounded-md border border-neutral-200 hover:border-maroon uppercase text-[10px] font-medium"
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Enquiries ({enquiries.length})
                      </h2>
                      <span className="text-xs text-neutral-500">
                        Subscribers: <strong className="text-charcoal">{subscribersCount}</strong>
                      </span>
                    </div>
                    {enquiries.length === 0 ? (
                      <div className={`${cardCls} p-6 text-xs text-neutral-500`}>
                        No contact enquiries yet.
                      </div>
                    ) : (
                      enquiries.map((enq) => (
                        <div key={enq.id} className={`${cardCls} p-4 space-y-2 text-xs`}>
                          <div className="flex justify-between items-center gap-2">
                            <strong>
                              {enq.name} ({enq.email})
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
                              className="px-2.5 py-1 rounded-md bg-[#FAF8F4] border border-neutral-200"
                            >
                              <option value="new">New</option>
                              <option value="in_progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </div>
                          <p className="font-medium text-charcoal">{enq.subject}</p>
                          <p className="text-neutral-600">{enq.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 7. STORE SETTINGS */}
            {tab === "settings" && settings && (
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Operations
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Store Settings
                    </h1>
                    <p className="text-xs text-neutral-500 mt-1">
                      Shipping rules, COD, tax, size conversion, and legal policies.{" "}
                      <Link href="/admin/website" className="text-maroon underline">
                        Open Website Content Editor →
                      </Link>
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-2.5 rounded-lg bg-maroon text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60"
                  >
                    {savingSettings ? "Saving..." : "Save Settings"}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div className={`${cardCls} p-6 space-y-3.5`}>
                    <h2 className="editorial-heading text-2xl font-medium">
                      Brand &amp; Contact
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Brand Name</span>
                        <input
                          value={settings.brand_name}
                          onChange={(e) =>
                            setSettings({ ...settings, brand_name: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Punjabi Name</span>
                        <input
                          value={settings.brand_name_punjabi}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              brand_name_punjabi: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Tagline</span>
                        <input
                          value={settings.tagline}
                          onChange={(e) =>
                            setSettings({ ...settings, tagline: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Logo URL</span>
                        <input
                          value={settings.logo_url}
                          onChange={(e) =>
                            setSettings({ ...settings, logo_url: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="block pb-1 text-neutral-600">Support Email</span>
                      <input
                        value={settings.support_email}
                        onChange={(e) =>
                          setSettings({ ...settings, support_email: e.target.value })
                        }
                        className={inputCls}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">WhatsApp Number</span>
                        <input
                          value={settings.whatsapp_number}
                          onChange={(e) =>
                            setSettings({ ...settings, whatsapp_number: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Instagram URL</span>
                        <input
                          value={settings.instagram_url}
                          onChange={(e) =>
                            setSettings({ ...settings, instagram_url: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="block pb-1 text-neutral-600">Business Address</span>
                      <input
                        value={settings.business_address}
                        onChange={(e) =>
                          setSettings({ ...settings, business_address: e.target.value })
                        }
                        className={inputCls}
                      />
                    </label>
                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settings.show_business_address}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              show_business_address: e.target.checked,
                            })
                          }
                          className="accent-maroon"
                        />
                        <span>Show address on site</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settings.show_gst_details}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              show_gst_details: e.target.checked,
                            })
                          }
                          className="accent-maroon"
                        />
                        <span>Show GSTIN</span>
                      </label>
                    </div>
                    <label className="block">
                      <span className="block pb-1 text-neutral-600">GSTIN Number</span>
                      <input
                        value={settings.gst_number}
                        onChange={(e) =>
                          setSettings({ ...settings, gst_number: e.target.value })
                        }
                        className={inputCls}
                      />
                    </label>
                  </div>

                  <div className={`${cardCls} p-6 space-y-3.5`}>
                    <h2 className="editorial-heading text-2xl font-medium">
                      Shipping, COD &amp; Returns
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Standard Shipping (₹)</span>
                        <input
                          type="number"
                          value={settings.standard_shipping_inr}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              standard_shipping_inr: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Express Shipping (₹)</span>
                        <input
                          type="number"
                          value={settings.express_shipping_inr}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              express_shipping_inr: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Standard ETA</span>
                        <input
                          value={settings.delivery_estimate_standard}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              delivery_estimate_standard: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Express ETA</span>
                        <input
                          value={settings.delivery_estimate_express}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              delivery_estimate_express: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Free Shipping Min (₹)</span>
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
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">COD Fee (₹)</span>
                        <input
                          type="number"
                          value={settings.cod_fee_inr}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              cod_fee_inr: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settings.cod_enabled}
                          onChange={(e) =>
                            setSettings({ ...settings, cod_enabled: e.target.checked })
                          }
                          className="accent-maroon"
                        />
                        <span>Enable Cash on Delivery</span>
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
                          className="accent-maroon"
                        />
                        <span>Prices include taxes</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Return Window (Days)</span>
                        <input
                          type="number"
                          value={settings.return_window_days}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              return_window_days: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className="block pb-1 text-neutral-600">Currency</span>
                        <input
                          value={settings.currency}
                          onChange={(e) =>
                            setSettings({ ...settings, currency: e.target.value })
                          }
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="block pb-1 text-neutral-600">Exchange Summary</span>
                      <textarea
                        rows={2}
                        value={settings.exchange_conditions}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            exchange_conditions: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </label>
                  </div>

                  {/* Size Chart */}
                  <div className={`${cardCls} p-6 space-y-4 md:col-span-2`}>
                    <h2 className="editorial-heading text-2xl font-medium">
                      Size Conversion Chart
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {settings.size_chart.map((row, idx) => (
                        <div
                          key={row.in_size}
                          className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-2"
                        >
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
                              className="px-2 py-1 rounded border border-neutral-200 bg-white"
                            />
                            <input
                              value={row.eu_size}
                              onChange={(e) => {
                                const next = [...settings.size_chart];
                                next[idx] = { ...row, eu_size: e.target.value };
                                setSettings({ ...settings, size_chart: next });
                              }}
                              placeholder="EU"
                              className="px-2 py-1 rounded border border-neutral-200 bg-white"
                            />
                          </div>
                          <input
                            value={row.foot_length_cm}
                            onChange={(e) => {
                              const next = [...settings.size_chart];
                              next[idx] = { ...row, foot_length_cm: e.target.value };
                              setSettings({ ...settings, size_chart: next });
                            }}
                            placeholder="cm"
                            className="w-full px-2 py-1 rounded border border-neutral-200 bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* All 6 Store Policies */}
                  <div className={`${cardCls} p-6 space-y-4 md:col-span-2`}>
                    <h2 className="editorial-heading text-2xl font-medium">
                      Legal &amp; Policy Documents
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(
                        [
                          ["shipping", "Shipping Policy"],
                          ["returns", "Return & Exchange Policy"],
                          ["refund", "Refund Policy"],
                          ["cancellation", "Cancellation Policy"],
                          ["privacy", "Privacy Policy"],
                          ["terms", "Terms & Conditions"],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block">
                          <span className="block pb-1.5 font-medium text-neutral-700">
                            {label}
                          </span>
                          <textarea
                            rows={5}
                            value={settings.policies[key]}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                policies: {
                                  ...settings.policies,
                                  [key]: e.target.value,
                                },
                              })
                            }
                            className={inputCls}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </form>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
