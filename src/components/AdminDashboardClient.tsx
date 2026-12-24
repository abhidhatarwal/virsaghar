"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  Download,
  Globe,
  LogOut,
  MessageSquare,
  Network,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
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
  type StaffTask,
  type TeamMessage,
} from "@/lib/types";
import { DEPARTMENT_CONFIG, isStaffAccount, userHasCapability } from "@/lib/departments";
import type { AuthUser } from "./StoreProvider";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";
import { AdminWebsiteClient } from "./AdminWebsiteClient";
import { AdminTeamHub } from "./AdminTeamHub";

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

type UnifiedTab =
  | "overview"
  | "orders"
  | "products"
  | "customers"
  | "website"
  | "analytics"
  | "comms"
  | "team";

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

  const [tab, setTab] = useState<UnifiedTab>("overview");
  const [customerSub, setCustomerSub] = useState<"directory" | "enquiries" | "reviews">("directory");
  const [websiteSub, setWebsiteSub] = useState<"editor" | "coupons">("editor");
  const [analyticsSub, setAnalyticsSub] = useState<"behavior" | "revenue" | "settings">("behavior");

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
      is_active: boolean;
      total_orders: number;
      total_spent_inr: number;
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
      is_active: boolean;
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
  const [pinnedMessages, setPinnedMessages] = useState<TeamMessage[]>([]);
  const [openTasks, setOpenTasks] = useState<StaffTask[]>([]);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [statusBanner, setStatusBanner] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");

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

  const isStaff = isStaffAccount(user);
  const isExecutive = user?.role === "admin";
  const userDept = user?.department || (isExecutive ? "executive" : "brand_marketing");
  const deptMeta = DEPARTMENT_CONFIG[userDept];

  const loadAll = useCallback(async () => {
    if (!user || !isStaffAccount(user)) return;
    setLoading(true);
    try {
      const canProducts = userHasCapability(user, "products");
      const canOrders = userHasCapability(user, "orders_read");
      const canCustomers = userHasCapability(user, "customers");
      const canCoupons = userHasCapability(user, "coupons");
      const canReviews = userHasCapability(user, "reviews");
      const canEnquiries = userHasCapability(user, "enquiries");

      const calls: Promise<Response>[] = [
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
        fetch("/api/portal/messages", { cache: "no-store" }),
        fetch("/api/portal/tasks", { cache: "no-store" }),
      ];

      if (canProducts) calls.push(fetch("/api/admin/products", { cache: "no-store" }));
      if (canOrders) calls.push(fetch("/api/admin/orders", { cache: "no-store" }));
      if (canCustomers) calls.push(fetch("/api/admin/customers", { cache: "no-store" }));
      if (canCoupons) calls.push(fetch("/api/admin/coupons", { cache: "no-store" }));
      if (canReviews) calls.push(fetch("/api/admin/reviews", { cache: "no-store" }));
      if (canEnquiries) calls.push(fetch("/api/admin/enquiries", { cache: "no-store" }));

      const resList = await Promise.all(calls);
      let idx = 0;

      const ovRes = resList[idx++];
      if (ovRes?.ok) setOverview((await ovRes.json()) as OverviewData);

      const stRes = resList[idx++];
      if (stRes?.ok) {
        const d = (await stRes.json()) as { settings: SiteSettings };
        setSettings(d.settings);
      }

      const mRes = resList[idx++];
      if (mRes?.ok) {
        const d = (await mRes.json()) as { messages: TeamMessage[] };
        setPinnedMessages((d.messages || []).filter((m) => m.is_pinned).slice(0, 4));
      }

      const tRes = resList[idx++];
      if (tRes?.ok) {
        const d = (await tRes.json()) as { tasks: StaffTask[] };
        setOpenTasks((d.tasks || []).filter((t) => t.status !== "done"));
      }

      if (canProducts) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as {
            products: ProductWithDetails[];
            categories: { id: string; name: string }[];
          };
          setProducts(d.products || []);
          setCategories(d.categories || []);
        }
      }
      if (canOrders) {
        const r = resList[idx++];
        if (r?.ok) setOrders(((await r.json()) as { orders: Order[] }).orders || []);
      }
      if (canCustomers) {
        const r = resList[idx++];
        if (r?.ok)
          setCustomers(((await r.json()) as { customers: typeof customers }).customers || []);
      }
      if (canCoupons) {
        const r = resList[idx++];
        if (r?.ok) setCoupons(((await r.json()) as { coupons: typeof coupons }).coupons || []);
      }
      if (canReviews) {
        const r = resList[idx++];
        if (r?.ok) setReviews(((await r.json()) as { reviews: typeof reviews }).reviews || []);
      }
      if (canEnquiries) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as {
            enquiries: typeof enquiries;
            subscribers: unknown[];
          };
          setEnquiries(d.enquiries || []);
          setSubscribersCount((d.subscribers || []).length);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab");
      if (t === "overview" || t === "orders" || t === "products" || t === "comms" || t === "team") {
        setTab(t);
      } else if (t === "customers" || t === "reviews") {
        setTab("customers");
        if (t === "reviews") setCustomerSub("reviews");
      } else if (t === "website" || t === "coupons") {
        setTab("website");
        setWebsiteSub(t === "coupons" ? "coupons" : "editor");
      } else if (t === "analytics" || t === "settings") {
        setTab("analytics");
        setAnalyticsSub(t === "settings" ? "settings" : "behavior");
      }
    }
  }, []);

  // Pick smart default sub-tabs depending on the logged-in department
  useEffect(() => {
    if (!user) return;
    if (!userHasCapability(user, "customers")) {
      if (userHasCapability(user, "enquiries")) setCustomerSub("enquiries");
      else if (userHasCapability(user, "reviews")) setCustomerSub("reviews");
    }
    if (!userHasCapability(user, "website") && userHasCapability(user, "coupons")) {
      setWebsiteSub("coupons");
    }
    if (!userHasCapability(user, "analytics")) {
      if (userHasCapability(user, "overview")) setAnalyticsSub("revenue");
      else if (userHasCapability(user, "settings")) setAnalyticsSub("settings");
    }
  }, [user]);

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
      setStatusBanner("Image uploaded cleanly.");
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
      setStatusBanner("Product created cleanly.");
      void loadAll();
    } else {
      const d = (await res.json()) as { error?: string };
      setStatusBanner(d.error || "Failed to create product.");
    }
  };

  const updateVariantStock = async (
    productId: string,
    variantId: string,
    newQty: number
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const updatedVariants = product.variants.map((v) =>
      v.id === variantId ? { ...v, stock_quantity: Math.max(0, newQty) } : v
    );
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variants: updatedVariants.map((v) => ({
          id: v.id,
          colour_name: v.colour_name,
          colour_hex: v.colour_hex,
          size: v.size,
          stock_quantity: v.stock_quantity,
          is_active: v.is_active,
        })),
      }),
    });
    if (res.ok) {
      setStatusBanner(`Stock updated for ${product.name}.`);
      void loadAll();
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: {
      order_status?: string;
      payment_status?: string;
      tracking_number?: string;
      shipping_partner?: string;
      note?: string;
    }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      setStatusBanner("Order updated cleanly.");
      void loadAll();
    } else {
      const d = (await res.json()) as { error?: string };
      setStatusBanner(d.error || "Order update failed.");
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
      if (res.ok) setStatusBanner("Store settings saved cleanly.");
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
              VIRSA GHAR · Unified Workspace
            </p>
            <h1 className="editorial-heading text-3xl font-medium text-charcoal">
              Staff &amp; Co-Founder Sign In
            </h1>
            {user && !isStaff && (
              <p className="text-xs text-maroon pt-1">
                Signed in as customer ({user.email}). Staff or Co-Founder credentials required.
              </p>
            )}
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 block">
                Work Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@virsaghar.shop"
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
              {loggingIn ? "Signing In..." : "Enter Workspace"}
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

  const rawWorkNav: {
    id: UnifiedTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }[] = [
    { id: "overview", label: "Overview", icon: BarChart3, visible: true },
    {
      id: "orders",
      label: "Orders & Dispatch",
      icon: ShoppingBag,
      visible: userHasCapability(user, "orders_read"),
    },
    {
      id: "products",
      label: "Products & Stock",
      icon: Package,
      visible: userHasCapability(user, "products"),
    },
    {
      id: "customers",
      label: "Customers & Support",
      icon: Users,
      visible:
        userHasCapability(user, "customers") ||
        userHasCapability(user, "enquiries") ||
        userHasCapability(user, "reviews"),
    },
    {
      id: "website",
      label: "Website & Campaigns",
      icon: Globe,
      visible: userHasCapability(user, "website") || userHasCapability(user, "coupons"),
    },
    {
      id: "analytics",
      label: "Analytics & Finance",
      icon: Activity,
      visible:
        userHasCapability(user, "analytics") ||
        userHasCapability(user, "overview") ||
        userHasCapability(user, "settings"),
    },
  ];
  const workNav = rawWorkNav.filter((i) => i.visible);

  const teamNav: {
    id: UnifiedTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "comms", label: "Messages & Tasks", icon: MessageSquare },
    { id: "team", label: "Team & Org Chart", icon: Network },
  ];

  const allNav = [...workNav, ...teamNav];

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

  const filteredCustomers = customers.filter((c) => {
    if (!customerSearch.trim()) return true;
    const q = customerSearch.trim().toLowerCase();
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q)
    );
  });

  const canCreateProduct = isExecutive || userDept === "brand_marketing";
  const canDispatch = userHasCapability(user, "orders_dispatch");
  const canFinance = userHasCapability(user, "orders_finance");

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-charcoal">
      {/* Single Clean Unified Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={settings?.logo_url || "/images/virsa-ghar-logo.png"}
              alt="VIRSA GHAR"
              className="h-9 w-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="editorial-heading text-lg font-semibold tracking-[0.08em] leading-none">
                  VIRSA GHAR
                </p>
                <span
                  className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${deptMeta.badgeCls}`}
                >
                  {deptMeta.shortName}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                {user.full_name} ({user.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="p-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Mobile Navigation Pills */}
        <nav className="flex lg:hidden gap-2 overflow-x-auto pb-4 mb-4 border-b border-neutral-200/80">
          {allNav.map((item) => {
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
        </nav>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Unified Grouped Desktop Sidebar */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-24">
            <div className={`${cardCls} p-3 space-y-4`}>
              <div className="space-y-1">
                <p className="px-3 pb-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
                  Work
                </p>
                {workNav.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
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
              </div>

              <div className="space-y-1 pt-2 border-t border-neutral-100">
                <p className="px-3 pb-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
                  Team
                </p>
                {teamNav.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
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
              </div>
            </div>

            <div className={`${cardCls} p-4 space-y-1 text-xs`}>
              <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
                Profile Scope
              </p>
              <p className="font-medium text-charcoal">{deptMeta.name}</p>
              <p className="text-[11px] text-neutral-500 leading-relaxed">{deptMeta.summary}</p>
            </div>
          </aside>

          {/* Unified Main Workspace Canvas */}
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

            {/* 1. UNIFIED OVERVIEW */}
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      {deptMeta.portalLabel}
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Namaste, {user.full_name}
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(isExecutive || canFinance) && (
                      <a
                        href="/api/admin/export?type=orders"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal"
                      >
                        <Download className="w-3.5 h-3.5" /> Orders CSV
                      </a>
                    )}
                    {userHasCapability(user, "export_inventory") && (
                      <a
                        href="/api/admin/export?type=inventory"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal"
                      >
                        <Download className="w-3.5 h-3.5" /> Inventory CSV
                      </a>
                    )}
                  </div>
                </div>

                {overview && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {(isExecutive || userDept === "finance_accounts") && (
                      <>
                        <div className={`${cardCls} p-4 sm:p-5`}>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                            Total Sales
                          </p>
                          <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                            ₹{overview.summary.total_sales.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className={`${cardCls} p-4 sm:p-5`}>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                            Monthly Revenue
                          </p>
                          <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums text-maroon">
                            ₹{overview.summary.monthly_revenue.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </>
                    )}
                    <div className={`${cardCls} p-4 sm:p-5`}>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                        Total Orders
                      </p>
                      <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                        {overview.summary.total_orders}
                      </p>
                    </div>
                    <div className={`${cardCls} p-4 sm:p-5`}>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                        Pending Dispatch
                      </p>
                      <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                        {overview.summary.pending_orders}
                      </p>
                    </div>
                    <div className={`${cardCls} p-4 sm:p-5`}>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                        Low-Stock Sizes
                      </p>
                      <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums text-amber-700">
                        {overview.lowStock.length}
                      </p>
                    </div>
                    <div className={`${cardCls} p-4 sm:p-5`}>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                        Open Team Tasks
                      </p>
                      <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                        {openTasks.length}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Pinned Team Notices */}
                  <div className={`${cardCls} p-6 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Pinned Team Notices
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab("comms")}
                        className="text-xs text-maroon hover:underline"
                      >
                        Open Messaging →
                      </button>
                    </div>
                    {pinnedMessages.length === 0 ? (
                      <p className="text-xs text-neutral-500">
                        No pinned notices. Pin key messages inside Messages &amp; Tasks.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {pinnedMessages.map((m) => (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 text-xs space-y-1"
                          >
                            <p className="font-semibold text-charcoal">
                              {m.subject || m.sender_name}{" "}
                              <span className="font-normal text-neutral-400">#{m.channel}</span>
                            </p>
                            <p className="text-neutral-600">{m.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Low-Stock Alerts OR Open Tasks */}
                  <div className={`${cardCls} p-6 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h2 className="editorial-heading text-2xl font-medium">
                        {userDept === "inventory_dispatch"
                          ? "Low-Stock Variants"
                          : "Open Tasks & Handoffs"}
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          setTab(userDept === "inventory_dispatch" ? "products" : "comms")
                        }
                        className="text-xs text-maroon hover:underline"
                      >
                        Manage →
                      </button>
                    </div>
                    {userDept === "inventory_dispatch" && overview ? (
                      <div className="divide-y divide-neutral-100 text-xs">
                        {overview.lowStock.slice(0, 6).map((v) => (
                          <div key={v.id} className="py-2 flex justify-between">
                            <span>
                              {v.product_name} ({v.colour_name} · Sz {v.size})
                            </span>
                            <strong className="text-maroon tabular-nums">
                              {v.stock_quantity} left
                            </strong>
                          </div>
                        ))}
                      </div>
                    ) : openTasks.length === 0 ? (
                      <p className="text-xs text-neutral-500">All team tasks completed.</p>
                    ) : (
                      <div className="space-y-2">
                        {openTasks.slice(0, 5).map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 text-xs flex items-center justify-between gap-2"
                          >
                            <div>
                              <p className="font-medium text-charcoal">{t.title}</p>
                              <p className="text-[11px] text-neutral-500">
                                {DEPARTMENT_CONFIG[t.department]?.shortName} · {t.priority}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px]">
                              {t.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. ORDERS & DISPATCH */}
            {tab === "orders" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Fulfilment &amp; Settlement
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Orders &amp; Dispatch ({filteredOrders.length})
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
                    <p className="editorial-heading text-2xl text-charcoal">No Orders Found</p>
                    <p className="text-xs text-neutral-500">
                      Orders placed on the storefront appear here automatically.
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

                        {(canDispatch || canFinance) && (
                          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-neutral-100 text-xs">
                            {canDispatch && (
                              <>
                                <select
                                  value={ord.order_status}
                                  onChange={(e) =>
                                    void handleOrderUpdate(ord.id, {
                                      order_status: e.target.value,
                                    })
                                  }
                                  className="px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200 font-medium focus:border-maroon focus:outline-none"
                                >
                                  {[
                                    "Order Placed",
                                    "Payment Confirmed",
                                    "Processing",
                                    "Packed",
                                    "Shipped",
                                    "Out for Delivery",
                                    "Delivered",
                                  ].map((s) => (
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
                              </>
                            )}

                            {canFinance && (
                              <div className="flex gap-2 ml-auto">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleOrderUpdate(ord.id, { payment_status: "paid" })
                                  }
                                  className="px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-emerald-600 text-emerald-700 font-medium"
                                >
                                  Mark Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleOrderUpdate(ord.id, {
                                      order_status: "Refunded",
                                      payment_status: "refunded",
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-maroon text-maroon font-medium"
                                >
                                  Refund / Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. PRODUCTS & STOCK */}
            {tab === "products" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Catalogue &amp; Size Inventory
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Products &amp; Stock ({products.length})
                    </h1>
                  </div>
                  {canCreateProduct && (
                    <button
                      type="button"
                      onClick={() => setShowNewProduct((s) => !s)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] font-medium hover:bg-maroon transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{showNewProduct ? "Close Form" : "Add Product"}</span>
                    </button>
                  )}
                </div>

                {showNewProduct && canCreateProduct && (
                  <form onSubmit={handleCreateProduct} className={`${cardCls} p-6 space-y-4`}>
                    <h2 className="editorial-heading text-2xl font-medium">New Jutti Listing</h2>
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
                        placeholder="Original Price ₹"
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
                            <p className="editorial-heading text-2xl font-medium">{p.name}</p>
                            <p className="text-xs text-neutral-500">
                              SKU {p.sku} · ₹{p.selling_price_inr.toLocaleString("en-IN")} · Total
                              Stock: <strong className="text-charcoal">{p.total_stock}</strong>
                            </p>
                          </div>
                        </div>

                        {canCreateProduct && (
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
                        )}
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

            {/* 4. CUSTOMERS & SUPPORT */}
            {tab === "customers" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Shopper Directory &amp; Care
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Customers &amp; Support
                    </h1>
                  </div>
                  <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
                    {userHasCapability(user, "customers") && (
                      <button
                        type="button"
                        onClick={() => setCustomerSub("directory")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          customerSub === "directory"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Customers ({customers.length})
                      </button>
                    )}
                    {userHasCapability(user, "enquiries") && (
                      <button
                        type="button"
                        onClick={() => setCustomerSub("enquiries")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          customerSub === "enquiries"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Inbox ({enquiries.length})
                      </button>
                    )}
                    {userHasCapability(user, "reviews") && (
                      <button
                        type="button"
                        onClick={() => setCustomerSub("reviews")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          customerSub === "reviews"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Reviews ({reviews.length})
                      </button>
                    )}
                  </div>
                </div>

                {customerSub === "directory" && userHasCapability(user, "customers") && (
                  <div className="space-y-4">
                    <div className="relative max-w-xs">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        placeholder="Search customers..."
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        className={`${inputCls} pl-8`}
                      />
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
                            {filteredCustomers.map((c) => (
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

                {customerSub === "enquiries" && userHasCapability(user, "enquiries") && (
                  <div className="space-y-3">
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span>Customer Messages</span>
                      <span>
                        Newsletter Subscribers:{" "}
                        <strong className="text-charcoal">{subscribersCount}</strong>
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
                )}

                {customerSub === "reviews" && userHasCapability(user, "reviews") && (
                  <div className="space-y-3">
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
                            <span className="uppercase text-maroon font-medium">{r.status}</span>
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
                )}
              </div>
            )}

            {/* 5. WEBSITE & CAMPAIGNS */}
            {tab === "website" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Storefront &amp; Promotions
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Website &amp; Campaigns
                    </h1>
                  </div>
                  <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
                    {userHasCapability(user, "website") && (
                      <button
                        type="button"
                        onClick={() => setWebsiteSub("editor")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          websiteSub === "editor"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Website Content
                      </button>
                    )}
                    {userHasCapability(user, "coupons") && (
                      <button
                        type="button"
                        onClick={() => setWebsiteSub("coupons")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          websiteSub === "coupons"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Coupons ({coupons.length})
                      </button>
                    )}
                  </div>
                </div>

                {websiteSub === "editor" && userHasCapability(user, "website") && (
                  <AdminWebsiteClient initialUser={user} embedded />
                )}

                {websiteSub === "coupons" && userHasCapability(user, "coupons") && (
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
                      <h2 className="editorial-heading text-2xl font-medium">Create Coupon</h2>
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
                                  body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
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
                )}
              </div>
            )}

            {/* 6. ANALYTICS & FINANCE */}
            {tab === "analytics" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Intelligence, Revenue &amp; Configuration
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Analytics &amp; Finance
                    </h1>
                  </div>
                  <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
                    {userHasCapability(user, "analytics") && (
                      <button
                        type="button"
                        onClick={() => setAnalyticsSub("behavior")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          analyticsSub === "behavior"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Site Analytics
                      </button>
                    )}
                    {(isExecutive || userHasCapability(user, "overview")) && (
                      <button
                        type="button"
                        onClick={() => setAnalyticsSub("revenue")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          analyticsSub === "revenue"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Sales &amp; Categories
                      </button>
                    )}
                    {userHasCapability(user, "settings") && (
                      <button
                        type="button"
                        onClick={() => setAnalyticsSub("settings")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          analyticsSub === "settings"
                            ? "bg-charcoal text-ivory"
                            : "text-neutral-600"
                        }`}
                      >
                        Store &amp; GST Settings
                      </button>
                    )}
                  </div>
                </div>

                {analyticsSub === "behavior" && userHasCapability(user, "analytics") && (
                  <AdminAnalyticsTab />
                )}

                {analyticsSub === "revenue" && overview && (
                  <div className="space-y-6">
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
                )}

                {analyticsSub === "settings" &&
                  settings &&
                  userHasCapability(user, "settings") && (
                    <form onSubmit={handleSaveSettings} className="space-y-6">
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="px-6 py-2.5 rounded-lg bg-maroon text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60"
                        >
                          {savingSettings ? "Saving..." : "Save Store Settings"}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                        <div className={`${cardCls} p-6 space-y-3.5`}>
                          <h2 className="editorial-heading text-2xl font-medium">
                            Brand &amp; Tax Info
                          </h2>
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
                        </div>

                        <div className={`${cardCls} p-6 space-y-3.5`}>
                          <h2 className="editorial-heading text-2xl font-medium">
                            Shipping, COD &amp; Returns
                          </h2>
                          <div className="grid grid-cols-2 gap-3">
                            <label className="block">
                              <span className="block pb-1 text-neutral-600">
                                Standard Shipping (₹)
                              </span>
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
                              <span className="block pb-1 text-neutral-600">
                                Free Shipping Min (₹)
                              </span>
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
                          </div>
                          <div className="grid grid-cols-2 gap-3">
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
                            <label className="block">
                              <span className="block pb-1 text-neutral-600">
                                Return Window (Days)
                              </span>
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
                                checked={settings.show_gst_details}
                                onChange={(e) =>
                                  setSettings({ ...settings, show_gst_details: e.target.checked })
                                }
                                className="accent-maroon"
                              />
                              <span>Show GSTIN on site</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </form>
                  )}
              </div>
            )}

            {/* 7. MESSAGES & TASKS */}
            {tab === "comms" && (
              <AdminTeamHub user={user} mode="comms" onStatusBanner={setStatusBanner} />
            )}

            {/* 8. TEAM & ORG CHART */}
            {tab === "team" && (
              <AdminTeamHub user={user} mode="team" onStatusBanner={setStatusBanner} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
