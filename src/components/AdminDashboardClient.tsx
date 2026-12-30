"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Check,
  ClipboardList,
  Download,
  Globe,
  Inbox,
  LogOut,
  Mail,
  MessageSquare,
  Network,
  Package,
  Plus,
  Search,
  Settings,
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
} from "@/lib/types";
import { DEPARTMENT_CONFIG, isStaffAccount, userHasCapability } from "@/lib/departments";
import type { AuthUser } from "./StoreProvider";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";
import { AdminWebsiteClient } from "./AdminWebsiteClient";
import { AdminMessagesView } from "./AdminMessagesView";
import { AdminEmailsView } from "./AdminEmailsView";
import { AdminOrgChartView } from "./AdminOrgChartView";
import { AdminProfileView } from "./AdminProfileView";
import { AdminTasksView } from "./AdminTeamHub";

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

type AdminPageId =
  | "overview"
  | "analytics"
  | "orders"
  | "products"
  | "inventory"
  | "customers"
  | "website"
  | "enquiries"
  | "messages"
  | "emails"
  | "tasks"
  | "org"
  | "profile"
  | "settings";

const inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";
const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";

function getDisplayDesignation(user: AuthUser): string {
  const email = user.email.toLowerCase();
  if (email === "abhi@virsaghar.shop") return "CEO";
  if (email === "bharat@virsaghar.shop") return "COO";
  if (user.job_title) return user.job_title;
  const dept = user.department || "executive";
  return DEPARTMENT_CONFIG[dept]?.vpTitle || "Staff";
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

  const [tab, setTab] = useState<AdminPageId>("overview");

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
  const [backInStock, setBackInStock] = useState<
    {
      id: string;
      email: string;
      product_name: string;
      size: string;
      colour_name: string;
      created_at: string;
    }[]
  >([]);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [statusBanner, setStatusBanner] = useState("");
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

  const loadAll = useCallback(async () => {
    if (!user || !isStaffAccount(user)) return;
    const canProducts = userHasCapability(user, "products");
      const canOrders = userHasCapability(user, "orders_read");
      const canCustomers = userHasCapability(user, "customers");
      const canCoupons = userHasCapability(user, "coupons");
      const canReviews = userHasCapability(user, "reviews");
      const canEnquiries = userHasCapability(user, "enquiries");

      const calls: Promise<Response>[] = [
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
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
            backInStock: typeof backInStock;
          };
          setEnquiries(d.enquiries || []);
          setSubscribersCount((d.subscribers || []).length);
          setBackInStock(d.backInStock || []);
        }
      }
  }, [user]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab");
      if (t === "coupons") {
        setTab("settings");
        return;
      }
      if (t === "reviews") {
        setTab("enquiries");
        return;
      }
      const valid: AdminPageId[] = [
        "overview",
        "analytics",
        "orders",
        "products",
        "inventory",
        "customers",
        "website",
        "enquiries",
        "messages",
        "emails",
        "tasks",
        "org",
        "profile",
        "settings",
      ];
      if (t && valid.includes(t as AdminPageId)) setTab(t as AdminPageId);
    }
  }, []);

  useEffect(() => {
    if (isStaff) void loadAll();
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
        setLoginError("Access denied. Executive or VP staff credentials required.");
        return;
      }
      setUser(d.user);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("virsa-auth-changed"));
      }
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
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center px-4">
        <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-8 sm:p-10 max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/images/virsa-ghar-logo.png"
              alt="VIRSA GHAR"
              className="h-12 w-12 object-contain mx-auto"
            />
            <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
              VIRSA GHAR · Management Console
            </p>
            <h1 className="editorial-heading text-3xl font-medium text-charcoal">
              Executive &amp; Team Sign In
            </h1>
            {user && !isStaff && (
              <p className="text-xs text-maroon pt-1">
                Signed in as customer. Authorized team access required.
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

  const designation = getDisplayDesignation(user);

  interface NavItem {
    id: AdminPageId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: "Overview",
      items: [{ id: "overview", label: "Dashboard", icon: BarChart3, visible: true }],
    },
    {
      title: "Team Portal",
      items: [
        { id: "messages", label: "Team Chat", icon: MessageSquare, visible: true },
        { id: "emails", label: "Send Email", icon: Mail, visible: true },
        { id: "tasks", label: "Tasks", icon: ClipboardList, visible: true },
        { id: "org", label: "Org Chart", icon: Network, visible: true },
      ],
    },
    {
      title: "Tech and Website",
      items: [
        {
          id: "website",
          label: "Website Content",
          icon: Globe,
          visible: userHasCapability(user, "website"),
        },
        {
          id: "analytics",
          label: "Site Analytics",
          icon: Activity,
          visible: userHasCapability(user, "analytics"),
        },
      ],
    },
    {
      title: "Commerce",
      items: [
        {
          id: "orders",
          label: "Orders & Dispatch",
          icon: ShoppingBag,
          visible: userHasCapability(user, "orders_read"),
        },
        {
          id: "products",
          label: "Products",
          icon: Package,
          visible: userHasCapability(user, "products"),
        },
        {
          id: "inventory",
          label: "Inventory",
          icon: Boxes,
          visible: userHasCapability(user, "inventory") || userHasCapability(user, "products"),
        },
        {
          id: "customers",
          label: "Customers",
          icon: Users,
          visible: userHasCapability(user, "customers"),
        },
        {
          id: "enquiries",
          label: "Support & Reviews",
          icon: Inbox,
          visible: userHasCapability(user, "enquiries") || userHasCapability(user, "reviews"),
        },
        {
          id: "settings",
          label: "Store Settings",
          icon: Settings,
          visible: userHasCapability(user, "settings") || userHasCapability(user, "coupons"),
        },
      ],
    },
  ];

  const visibleGroups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.visible) }))
    .filter((g) => g.items.length > 0);
  const flatMobileNav = visibleGroups.flatMap((g) => g.items);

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
    <div className="min-h-screen bg-[#F6F5F1] text-charcoal">
      {/* Clean Executive Header: Name & Designation Only (No Email Shown) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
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
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-400 mt-0.5">
                Executive Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
            >
              <span>Storefront</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                setUser(null);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new Event("virsa-auth-changed"));
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 text-neutral-600 hover:text-maroon hover:border-maroon/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile Pill Navigation */}
        <nav className="flex lg:hidden gap-2 overflow-x-auto pb-4 mb-4 border-b border-neutral-200/80">
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              tab === "profile"
                ? "bg-maroon text-ivory border-maroon"
                : "bg-white border-neutral-200 text-charcoal"
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-maroon/15 text-maroon flex items-center justify-center text-[10px] font-bold">
              {user.full_name.slice(0, 1).toUpperCase()}
            </span>
            <span>
              {user.full_name} · {designation}
            </span>
          </button>
          {flatMobileNav.map((item) => {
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

        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* Systematic Multi-Section Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-24 space-y-3">
            {/* Top-Left Profile Card (Replaces Header Profile & My Profile Nav Link) */}
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 shadow-[0_1px_2px_rgba(24,24,27,0.03)] ${
                tab === "profile"
                  ? "bg-charcoal text-ivory border-charcoal"
                  : "bg-white border-neutral-200/80 hover:border-maroon"
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-semibold shrink-0 ${
                  tab === "profile" ? "bg-maroon text-ivory" : "bg-maroon/10 text-maroon"
                }`}
              >
                {user.full_name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 leading-tight">
                <span
                  className={`block text-xs font-bold truncate ${
                    tab === "profile" ? "text-[#E8C778]" : "text-charcoal"
                  }`}
                >
                  {user.full_name}
                </span>
                <span
                  className={`block text-[11px] truncate mt-0.5 font-medium ${
                    tab === "profile" ? "text-gold-light" : "text-maroon"
                  }`}
                >
                  {designation}
                </span>
              </span>
            </button>

            <div className={`${cardCls} p-3 space-y-4`}>
              {visibleGroups.map((group) => (
                <div key={group.title} className="space-y-0.5">
                  <p className="px-2.5 pb-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
                    {group.title}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                          active
                            ? "bg-charcoal text-ivory shadow-xs"
                            : "text-neutral-600 hover:bg-[#FAF8F4] hover:text-charcoal"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="lg:col-span-9 xl:col-span-10 space-y-6">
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

            {/* 1. OVERVIEW */}
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      {designation}
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Dashboard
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

                {settings && !settings.upi_vpa?.trim() && (
                  <div className="px-5 py-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
                    <div>
                      <p className="font-semibold">Online UPI Checkout needs your Business UPI ID</p>
                      <p className="text-amber-900/80 mt-0.5">
                        Add your VPA (e.g. <span className="font-mono">yourname@okaxis</span>) in Store Settings to enable live UPI QR payments at checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab("settings")}
                      className="px-4 py-2 rounded-lg bg-maroon text-ivory text-[11px] uppercase tracking-[0.14em] font-medium"
                    >
                      Configure UPI ID →
                    </button>
                  </div>
                )}

                {overview && (
                  <>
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
                          <div className={`${cardCls} p-4 sm:p-5`}>
                            <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                              Avg Order Value
                            </p>
                            <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                              ₹
                              {Math.round(overview.summary.avg_order_value).toLocaleString(
                                "en-IN"
                              )}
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
                          Today&apos;s Orders
                        </p>
                        <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums">
                          {overview.summary.todays_orders}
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
                          Delivered
                        </p>
                        <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums text-emerald-700">
                          {overview.summary.delivered_orders}
                        </p>
                      </div>
                      <div className={`${cardCls} p-4 sm:p-5`}>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
                          Low-Stock Variants
                        </p>
                        <p className="editorial-heading text-2xl sm:text-3xl font-medium pt-1.5 tabular-nums text-amber-700">
                          {overview.lowStock.length}
                        </p>
                      </div>
                    </div>

                    {(isExecutive || userDept === "finance_accounts") && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                                        height: `${Math.max(
                                          12,
                                          Math.round((d.revenue / maxRev) * 110)
                                        )}px`,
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
                  </>
                )}
              </div>
            )}

            {/* 2. SITE ANALYTICS */}
            {tab === "analytics" && <AdminAnalyticsTab />}

            {/* 3. ORDERS & DISPATCH */}
            {tab === "orders" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Fulfilment &amp; Payment Ledger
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
                      Customer orders placed on the storefront appear here in real time.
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
                            {ord.payment_utr && (
                              <span
                                className={`block px-2.5 py-0.5 rounded-full text-[10px] font-mono ${
                                  ord.payment_gateway_status === "manual_review" &&
                                  ord.payment_status === "pending"
                                    ? "bg-amber-100 text-amber-900 font-semibold"
                                    : "bg-emerald-50 text-emerald-800"
                                }`}
                              >
                                UTR: {ord.payment_utr}
                                {ord.payment_gateway_status === "manual_review" &&
                                ord.payment_status === "pending"
                                  ? " (Verify)"
                                  : ""}
                              </span>
                            )}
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
                                  {ord.payment_utr && ord.payment_status === "pending"
                                    ? "Verify UTR & Mark Paid"
                                    : "Mark Paid"}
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

            {/* 4. PRODUCTS CATALOG */}
            {tab === "products" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Merchandising &amp; Pricing
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Products ({products.length})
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
                    <div
                      key={p.id}
                      className={`${cardCls} p-5 flex flex-wrap items-center justify-between gap-4`}
                    >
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
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/products/${p.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ is_new_arrival: !p.is_new_arrival }),
                              });
                              void loadAll();
                            }}
                            className={`px-3 py-1.5 rounded-full font-medium border transition-colors ${
                              p.is_new_arrival
                                ? "border-maroon/40 bg-maroon/10 text-maroon"
                                : "border-neutral-200 bg-white text-neutral-600"
                            }`}
                          >
                            {p.is_new_arrival ? "New Arrival" : "Set New"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. DEDICATED INVENTORY PAGE */}
            {tab === "inventory" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Warehouse &amp; Size Control
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Inventory
                    </h1>
                  </div>
                  {userHasCapability(user, "export_inventory") && (
                    <a
                      href="/api/admin/export?type=inventory"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal"
                    >
                      <Download className="w-3.5 h-3.5" /> Inventory CSV
                    </a>
                  )}
                </div>

                {overview && overview.lowStock.length > 0 && (
                  <div className={`${cardCls} p-5 border-amber-200/80 bg-amber-50/40 space-y-3`}>
                    <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700" />
                      Low-Stock Alerts ({overview.lowStock.length} sizes at or below threshold)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {overview.lowStock.map((v) => (
                        <span
                          key={v.id}
                          className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-[11px] text-charcoal"
                        >
                          {v.product_name} · Sz {v.size}:{" "}
                          <strong className="text-maroon">{v.stock_quantity}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {products.map((p) => (
                    <div key={p.id} className={`${cardCls} p-5 space-y-3`}>
                      <div className="flex items-center justify-between text-xs">
                        <p className="font-semibold text-sm text-charcoal">
                          {p.name} <span className="text-neutral-400">({p.sku})</span>
                        </p>
                        <span className="tabular-nums text-neutral-500">
                          Total Stock: <strong className="text-charcoal">{p.total_stock}</strong>
                        </span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                        {p.variants.map((v) => (
                          <div
                            key={v.id}
                            className={`rounded-lg border p-2 text-xs ${
                              v.stock_quantity <= v.low_stock_threshold
                                ? "bg-amber-50 border-amber-300"
                                : "bg-[#FAF8F4] border-neutral-200/80"
                            }`}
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

                {backInStock.length > 0 && (
                  <div className={`${cardCls} p-6 space-y-3`}>
                    <h2 className="text-sm font-semibold">
                      Back-in-Stock Customer Requests ({backInStock.length})
                    </h2>
                    <div className="divide-y divide-neutral-100 text-xs">
                      {backInStock.map((req) => (
                        <div key={req.id} className="py-2 flex justify-between">
                          <span>
                            <strong>{req.email}</strong> requested{" "}
                            {req.product_name} (Size {req.size})
                          </span>
                          <span className="text-neutral-400 tabular-nums">
                            {req.created_at.slice(0, 10)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. DEDICATED CUSTOMERS DIRECTORY */}
            {tab === "customers" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Registered Shoppers
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Customers ({filteredCustomers.length})
                    </h1>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      placeholder="Search customers..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className={`${inputCls} pl-8`}
                    />
                  </div>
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

            {/* 8. DEDICATED WEBSITE CONTENT PAGE */}
            {tab === "website" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Storefront Copy &amp; Visuals
                  </p>
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                    Website Content
                  </h1>
                </div>
                <AdminWebsiteClient initialUser={user} embedded />
              </div>
            )}

            {/* 9. SUPPORT & REVIEWS (50:50 PARTITION) */}
            {tab === "enquiries" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Customer Care &amp; Verified Feedback
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Support &amp; Reviews
                    </h1>
                  </div>
                  <span className="text-xs text-neutral-500">
                    Newsletter Subscribers:{" "}
                    <strong className="text-charcoal">{subscribersCount}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Left 50%: Support Inbox */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Support Inbox ({enquiries.length})
                      </h2>
                    </div>

                    {!userHasCapability(user, "enquiries") ? (
                      <p className="text-xs text-neutral-500 py-4">
                        Support inbox is restricted for your department.
                      </p>
                    ) : enquiries.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-6 text-center">
                        No contact enquiries submitted yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {enquiries.map((enq) => (
                          <div
                            key={enq.id}
                            className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-2 text-xs"
                          >
                            <div className="flex justify-between items-center gap-2">
                              <strong className="truncate">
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
                                className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 shrink-0"
                              >
                                <option value="new">New</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                              </select>
                            </div>
                            <p className="font-medium text-charcoal">{enq.subject}</p>
                            <p className="text-neutral-600">{enq.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right 50%: Verified Reviews */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Reviews ({reviews.length})
                      </h2>
                    </div>

                    {!userHasCapability(user, "reviews") ? (
                      <p className="text-xs text-neutral-500 py-4">
                        Review moderation is managed by Executive Leadership and Tech &amp; Support.
                      </p>
                    ) : reviews.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-6 text-center">
                        No customer reviews submitted yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {reviews.map((r) => (
                          <div
                            key={r.id}
                            className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-2 text-xs"
                          >
                            <div className="flex justify-between gap-2">
                              <strong>
                                {r.customer_name} · {r.product_name} ({r.rating}/5)
                              </strong>
                              <span className="uppercase text-maroon font-medium shrink-0">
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
                                  className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-maroon uppercase text-[10px] font-medium"
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 11. TEAM CHAT PORTAL */}
            {tab === "messages" && (
              <AdminMessagesView user={user} onStatusBanner={setStatusBanner} />
            )}

            {/* 12. DIRECT EMAIL SYSTEM */}
            {tab === "emails" && (
              <AdminEmailsView user={user} onStatusBanner={setStatusBanner} />
            )}

            {/* 13. TASKS PAGE */}
            {tab === "tasks" && <AdminTasksView onStatusBanner={setStatusBanner} />}

            {/* 14. CLEAN ORG CHART TREE + DIRECTORY */}
            {tab === "org" && (
              <AdminOrgChartView user={user} onStatusBanner={setStatusBanner} />
            )}

            {/* 15. MY PROFILE */}
            {tab === "profile" && (
              <AdminProfileView
                onProfileUpdated={(patch) =>
                  setUser((prev) => (prev ? { ...prev, ...patch } : prev))
                }
                onStatusBanner={setStatusBanner}
              />
            )}

            {/* 18. STORE SETTINGS & COUPONS (50:50 SPLIT) */}
            {tab === "settings" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Operations, Policy &amp; Promotions
                  </p>
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                    Store Settings &amp; Coupons
                  </h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Left 50%: Store Settings Sections */}
                  <div className="space-y-6">
                    {!userHasCapability(user, "settings") ? (
                      <div className={`${cardCls} p-6 text-xs text-neutral-500`}>
                        Store configuration settings are restricted for your department.
                      </div>
                    ) : (
                      settings && (
                        <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
                          <div className={`${cardCls} p-6 space-y-3.5`}>
                            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                              <h2 className="editorial-heading text-2xl font-medium">
                                Brand &amp; Contact
                              </h2>
                              <button
                                type="submit"
                                disabled={savingSettings}
                                className="px-4 py-2 rounded-lg bg-maroon text-ivory text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60"
                              >
                                {savingSettings ? "Saving..." : "Save Settings"}
                              </button>
                            </div>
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
                                <span className="block pb-1 text-neutral-600">
                                  WhatsApp Number
                                </span>
                                <input
                                  value={settings.whatsapp_number}
                                  onChange={(e) =>
                                    setSettings({
                                      ...settings,
                                      whatsapp_number: e.target.value,
                                    })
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
                                  setSettings({
                                    ...settings,
                                    business_address: e.target.value,
                                  })
                                }
                                className={inputCls}
                              />
                            </label>
                          </div>

                          <div className={`${cardCls} p-6 space-y-3.5`}>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                              <h2 className="editorial-heading text-2xl font-medium">
                                UPI Payment Gateway
                              </h2>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                  settings.upi_enabled !== false && settings.upi_vpa?.trim()
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border border-amber-200"
                                }`}
                              >
                                {settings.upi_enabled !== false && settings.upi_vpa?.trim()
                                  ? "Live & Active"
                                  : "Needs UPI ID"}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 leading-relaxed">
                              Customers scan a dynamic UPI QR code or pay via GPay / PhonePe / Paytm and submit their 12-digit UTR for verification in Orders.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label className="block">
                                <span className="block pb-1 text-neutral-600">
                                  Business UPI ID (VPA)
                                </span>
                                <input
                                  type="text"
                                  placeholder="e.g. yourname@okaxis or 98xxxxxxxx@ybl"
                                  value={settings.upi_vpa || ""}
                                  onChange={(e) =>
                                    setSettings({
                                      ...settings,
                                      upi_vpa: e.target.value,
                                    })
                                  }
                                  className={`${inputCls} font-mono`}
                                />
                              </label>
                              <label className="block">
                                <span className="block pb-1 text-neutral-600">
                                  Account / Payee Name
                                </span>
                                <input
                                  type="text"
                                  placeholder="VIRSA GHAR"
                                  value={settings.upi_payee_name || "VIRSA GHAR"}
                                  onChange={(e) =>
                                    setSettings({
                                      ...settings,
                                      upi_payee_name: e.target.value,
                                    })
                                  }
                                  className={inputCls}
                                />
                              </label>
                            </div>
                            <label className="flex items-center gap-2 pt-1">
                              <input
                                type="checkbox"
                                checked={settings.upi_enabled !== false}
                                onChange={(e) =>
                                  setSettings({
                                    ...settings,
                                    upi_enabled: e.target.checked,
                                  })
                                }
                                className="accent-maroon"
                              />
                              <span>Enable Online UPI Checkout</span>
                            </label>
                          </div>

                          <div className={`${cardCls} p-6 space-y-3.5`}>
                            <h2 className="editorial-heading text-2xl font-medium border-b border-neutral-100 pb-3">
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
                                    setSettings({
                                      ...settings,
                                      cod_enabled: e.target.checked,
                                    })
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
                                    setSettings({
                                      ...settings,
                                      show_gst_details: e.target.checked,
                                    })
                                  }
                                  className="accent-maroon"
                                />
                                <span>Show GSTIN on site</span>
                              </label>
                            </div>
                          </div>
                        </form>
                      )
                    )}
                  </div>

                  {/* Right 50%: Coupons */}
                  <div className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                      <h2 className="editorial-heading text-2xl font-medium">
                        Coupons ({coupons.length})
                      </h2>
                    </div>

                    {!userHasCapability(user, "coupons") ? (
                      <p className="text-xs text-neutral-500 py-4">
                        Coupon management is restricted for your department.
                      </p>
                    ) : (
                      <div className="space-y-5">
                        {(isExecutive || userDept === "brand_marketing") && (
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
                            className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-3"
                          >
                            <p className="text-xs font-semibold text-charcoal">
                              Create New Coupon
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                required
                                placeholder="Code (e.g. FESTIVE15)"
                                value={cpCode}
                                onChange={(e) => setCpCode(e.target.value)}
                                className={`${inputCls} bg-white uppercase`}
                              />
                              <select
                                value={cpType}
                                onChange={(e) =>
                                  setCpType(e.target.value as "percentage" | "fixed")
                                }
                                className={`${inputCls} bg-white`}
                              >
                                <option value="percentage">Percentage (%)</option>
                                <option value="fixed">Fixed Amount (₹)</option>
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                required
                                type="number"
                                placeholder="Value"
                                value={cpValue}
                                onChange={(e) => setCpValue(e.target.value)}
                                className={`${inputCls} bg-white`}
                              />
                              <input
                                type="number"
                                placeholder="Min Order ₹"
                                value={cpMinOrder}
                                onChange={(e) => setCpMinOrder(e.target.value)}
                                className={`${inputCls} bg-white`}
                              />
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3">
                              <input
                                placeholder="Description"
                                value={cpDesc}
                                onChange={(e) => setCpDesc(e.target.value)}
                                className={`${inputCls} bg-white`}
                              />
                              <button
                                type="submit"
                                className="px-5 py-2.5 rounded-xl bg-charcoal text-ivory text-xs uppercase tracking-[0.14em] font-medium hover:bg-maroon transition-colors shrink-0"
                              >
                                Create Coupon
                              </button>
                            </div>
                          </form>
                        )}

                        {coupons.length === 0 ? (
                          <p className="text-xs text-neutral-500 text-center py-6">
                            No coupons created yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {coupons.map((c) => (
                              <div
                                key={c.id}
                                className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 flex flex-wrap items-center justify-between gap-3 text-xs"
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
                                {(isExecutive || userDept === "brand_marketing") && (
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
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
