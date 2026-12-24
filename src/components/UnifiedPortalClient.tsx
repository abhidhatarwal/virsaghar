"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  Globe,
  IndianRupee,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Network,
  PackageCheck,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  SlidersHorizontal,
  Tag,
  Truck,
  UserCheck,
  UserCog,
  Users,
  Wrench,
  X,
} from "lucide-react";
import {
  DEPARTMENT_CONFIG,
  DEPARTMENT_LIST,
  isStaffAccount,
  userHasCapability,
} from "@/lib/departments";
import type {
  DepartmentKey,
  Order,
  ProductWithDetails,
  StaffActivityLog,
  StaffProfile,
  StaffTask,
  TeamMessage,
} from "@/lib/types";
import type { AuthUser } from "./StoreProvider";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";

type PortalTab =
  | "overview"
  | "workspace"
  | "org"
  | "profiles"
  | "messages"
  | "tasks"
  | "users"
  | "logs";

type WorkspaceDept = Exclude<DepartmentKey, "executive">;

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

const CHANNELS = [
  { id: "all-team", label: "# All Team Announcements" },
  { id: "abhi-pod", label: "# Abhi Pod (Brand & Tech)" },
  { id: "bharat-pod", label: "# Bharat Pod (Dispatch & Finance)" },
  { id: "brand-marketing", label: "# Brand & Marketing" },
  { id: "tech-support", label: "# Tech & Support" },
  { id: "inventory-dispatch", label: "# Inventory & Dispatch" },
  { id: "finance-accounts", label: "# Finance & Accounts" },
];

interface CustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  total_orders: number;
  total_spent_inr: number;
  recent_order_at: string | null;
}

interface OverviewMetrics {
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
    product_id: string;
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
}

interface CouponRow {
  id: string;
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_order_inr: number;
  used_count: number;
  usage_limit: number | null;
  is_active: boolean;
}

interface ReviewRow {
  id: string;
  product_name: string;
  author_name: string;
  rating: number;
  comment: string;
  status: string;
  admin_reply: string;
  created_at: string;
}

interface EnquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  order_number: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export function UnifiedPortalClient({
  initialUser,
}: {
  initialUser: AuthUser | null;
}) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<PortalTab>("overview");
  const [activeDeptView, setActiveDeptView] = useState<WorkspaceDept>("brand_marketing");
  const [banner, setBanner] = useState("");
  const [loading, setLoading] = useState(false);

  // Core portal datasets
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [logs, setLogs] = useState<StaffActivityLog[]>([]);
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [backInStockCount, setBackInStockCount] = useState(0);

  // Messaging state
  const [selectedChannel, setSelectedChannel] = useState("all-team");
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [msgPriority, setMsgPriority] = useState<"normal" | "urgent" | "handoff">("normal");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Task state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDept, setTaskDept] = useState<DepartmentKey>("inventory_dispatch");
  const [taskPriority, setTaskPriority] = useState<"low" | "normal" | "high">("normal");
  const [taskFilterDept, setTaskFilterDept] = useState<string>("all");

  // Staff management state (Executive only)
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffDept, setNewStaffDept] = useState<WorkspaceDept>("brand_marketing");
  const [newStaffTitle, setNewStaffTitle] = useState("");
  const [editingStaff, setEditingStaff] = useState<StaffProfile | null>(null);
  const [editStaffDept, setEditStaffDept] = useState<DepartmentKey>("brand_marketing");
  const [editStaffTitle, setEditStaffTitle] = useState("");
  const [editStaffPassword, setEditStaffPassword] = useState("");

  // Workspace interactive states
  const [userSearch, setUserSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [dispatchInputs, setDispatchInputs] = useState<
    Record<string, { tracking: string; courier: string; status: string }>
  >({});
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponValue, setNewCouponValue] = useState("10");
  const [newCouponType, setNewCouponType] = useState<"percentage" | "fixed">("percentage");
  const [newCouponMin, setNewCouponMin] = useState("1999");

  const isStaff = isStaffAccount(user);
  const isExecutive = user?.role === "admin";
  const userDept: DepartmentKey = user?.department || (isExecutive ? "executive" : "brand_marketing");

  useEffect(() => {
    if (userDept !== "executive") {
      setActiveDeptView(userDept);
    }
  }, [userDept]);

  const loadPortalData = useCallback(async () => {
    if (!user || !isStaffAccount(user)) return;
    setLoading(true);
    try {
      const requests: Promise<Response>[] = [
        fetch("/api/portal/staff", { cache: "no-store" }),
        fetch("/api/portal/messages", { cache: "no-store" }),
        fetch("/api/portal/tasks", { cache: "no-store" }),
        fetch("/api/portal/logs", { cache: "no-store" }),
        fetch("/api/admin/overview", { cache: "no-store" }),
      ];

      const fetchOrders = userHasCapability(user, "orders_read");
      const fetchProducts = userHasCapability(user, "products");
      const fetchCustomers = userHasCapability(user, "customers");
      const fetchCoupons = userHasCapability(user, "coupons");
      const fetchReviews = userHasCapability(user, "reviews");
      const fetchEnquiries = userHasCapability(user, "enquiries");

      if (fetchOrders) requests.push(fetch("/api/admin/orders", { cache: "no-store" }));
      if (fetchProducts) requests.push(fetch("/api/admin/products", { cache: "no-store" }));
      if (fetchCustomers) requests.push(fetch("/api/admin/customers", { cache: "no-store" }));
      if (fetchCoupons) requests.push(fetch("/api/admin/coupons", { cache: "no-store" }));
      if (fetchReviews) requests.push(fetch("/api/admin/reviews", { cache: "no-store" }));
      if (fetchEnquiries) requests.push(fetch("/api/admin/enquiries", { cache: "no-store" }));

      const resList = await Promise.all(requests);
      let idx = 0;

      const stRes = resList[idx++];
      if (stRes.ok) {
        const d = (await stRes.json()) as { staff: StaffProfile[] };
        setStaff(d.staff || []);
      }

      const mRes = resList[idx++];
      if (mRes.ok) {
        const d = (await mRes.json()) as { messages: TeamMessage[] };
        setMessages(d.messages || []);
      }

      const tRes = resList[idx++];
      if (tRes.ok) {
        const d = (await tRes.json()) as { tasks: StaffTask[] };
        setTasks(d.tasks || []);
      }

      const lRes = resList[idx++];
      if (lRes.ok) {
        const d = (await lRes.json()) as { logs: StaffActivityLog[] };
        setLogs(d.logs || []);
      }

      const ovRes = resList[idx++];
      if (ovRes.ok) {
        setOverview((await ovRes.json()) as OverviewMetrics);
      }

      if (fetchOrders) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as { orders: Order[] };
          setOrders(d.orders || []);
        }
      }
      if (fetchProducts) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as { products: ProductWithDetails[] };
          setProducts(d.products || []);
        }
      }
      if (fetchCustomers) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as { customers: CustomerRow[] };
          setCustomers(d.customers || []);
        }
      }
      if (fetchCoupons) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as { coupons: CouponRow[] };
          setCoupons(d.coupons || []);
        }
      }
      if (fetchReviews) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as { reviews: ReviewRow[] };
          setReviews(d.reviews || []);
        }
      }
      if (fetchEnquiries) {
        const r = resList[idx++];
        if (r?.ok) {
          const d = (await r.json()) as {
            enquiries: EnquiryRow[];
            subscribers: unknown[];
            backInStock: unknown[];
          };
          setEnquiries(d.enquiries || []);
          setSubscribersCount((d.subscribers || []).length);
          setBackInStockCount((d.backInStock || []).length);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isStaff) {
      void loadPortalData();
    }
  }, [isStaff, loadPortalData]);

  const handleLogin = async (e: React.FormEvent) => {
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
        setLoginError("Customer accounts cannot access the internal team portal.");
        return;
      }
      setUser(d.user);
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/portal/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: selectedChannel,
          subject: msgSubject,
          body: msgBody,
          priority: msgPriority,
        }),
      });
      if (res.ok) {
        setMsgSubject("");
        setMsgBody("");
        setMsgPriority("normal");
        setBanner("Message posted to internal channel.");
        void loadPortalData();
      }
    } finally {
      setSendingMsg(false);
    }
  };

  const handleTogglePin = async (m: TeamMessage) => {
    const res = await fetch("/api/portal/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, is_pinned: !m.is_pinned }),
    });
    if (res.ok) void loadPortalData();
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch("/api/portal/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: taskTitle,
        description: taskDesc,
        department: taskDept,
        priority: taskPriority,
      }),
    });
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      setBanner("Task assigned to department.");
      void loadPortalData();
    }
  };

  const handleUpdateTaskStatus = async (
    id: string,
    status: "open" | "in_progress" | "done"
  ) => {
    const res = await fetch("/api/portal/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) void loadPortalData();
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/portal/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
        department: newStaffDept,
        job_title: newStaffTitle,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setShowAddStaff(false);
      setNewStaffName("");
      setNewStaffEmail("");
      setNewStaffPassword("");
      setNewStaffTitle("");
      setBanner("Staff profile created and portal access provisioned.");
      void loadPortalData();
    } else {
      setBanner(d.error || "Unable to create staff profile.");
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    const res = await fetch("/api/portal/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: editingStaff.user_id,
        department: editStaffDept,
        job_title: editStaffTitle,
        ...(editStaffPassword.trim() ? { new_password: editStaffPassword.trim() } : {}),
      }),
    });
    if (res.ok) {
      setEditingStaff(null);
      setEditStaffPassword("");
      setBanner(`Updated access for ${editingStaff.email}.`);
      void loadPortalData();
    }
  };

  const handleToggleStaffActive = async (member: StaffProfile) => {
    const res = await fetch("/api/portal/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: member.user_id,
        is_active: !member.is_active,
      }),
    });
    if (res.ok) {
      setBanner(`${member.email} ${member.is_active ? "paused" : "reactivated"}.`);
      void loadPortalData();
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    payload: {
      order_status?: string;
      payment_status?: string;
      tracking_number?: string;
      shipping_partner?: string;
    }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setBanner("Order updated cleanly.");
      void loadPortalData();
    } else {
      setBanner(d.error || "Unable to update order.");
    }
  };

  const handleAdjustStock = async (
    product: ProductWithDetails,
    variantId: string,
    nextStock: number
  ) => {
    const updatedVariants = product.variants.map((v) =>
      v.id === variantId ? { ...v, stock_quantity: Math.max(0, nextStock) } : v
    );
    const res = await fetch(`/api/admin/products/${product.id}`, {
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
      setBanner(`Stock updated for ${product.name}.`);
      void loadPortalData();
    }
  };

  const handleToggleProductBadge = async (
    product: ProductWithDetails,
    field: "is_bestseller" | "is_new_arrival" | "is_featured"
  ) => {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !product[field] }),
    });
    if (res.ok) {
      setBanner(`Updated highlight badge for ${product.name}.`);
      void loadPortalData();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCouponCode.trim().toUpperCase(),
        discount_type: newCouponType,
        discount_value: Number(newCouponValue),
        min_order_inr: Number(newCouponMin),
        description: `Campaign code ${newCouponCode.trim().toUpperCase()}`,
      }),
    });
    if (res.ok) {
      setNewCouponCode("");
      setBanner("Coupon created cleanly.");
      void loadPortalData();
    }
  };

  const channelMessages = useMemo(() => {
    return messages.filter((m) => m.channel === selectedChannel);
  }, [messages, selectedChannel]);

  const pinnedMessages = useMemo(() => {
    return messages.filter((m) => m.is_pinned).slice(0, 4);
  }, [messages]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [customers, userSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
    );
  }, [orders, orderSearch]);

  // Staff Login Gate
  if (!user || !isStaff) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center px-4 py-12">
        <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-8 sm:p-10 max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/images/virsa-ghar-logo.png"
              alt="VIRSA GHAR"
              className="h-12 w-12 object-contain mx-auto"
            />
            <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
              VIRSA GHAR · Unified Staff OS
            </p>
            <h1 className="editorial-heading text-3xl font-medium text-charcoal">
              Team &amp; Department Sign In
            </h1>
            <p className="text-xs text-neutral-500">
              Access your assigned department workspace, internal messages, org chart &amp; tools.
            </p>
            {user && !isStaff && (
              <p className="text-xs text-maroon pt-1">
                Signed in as customer ({user.email}). Staff credentials required.
              </p>
            )}
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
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
              className="w-full py-3 rounded-xl bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Enter Team Portal"}
            </button>
          </form>

          <div className="text-center text-xs text-neutral-500 pt-3 border-t border-neutral-100">
            <Link href="/" className="hover:text-maroon transition-colors">
              ← Return to VIRSA GHAR Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentDeptMeta = DEPARTMENT_CONFIG[userDept];
  const openTasksCount = tasks.filter(
    (t) => t.status !== "done" && (isExecutive || t.department === userDept)
  ).length;

  const PORTAL_NAV: {
    id: PortalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "workspace",
      label: isExecutive ? "Department Desks" : currentDeptMeta.shortName,
      icon: SlidersHorizontal,
    },
    { id: "org", label: "Organisation Chart", icon: Network },
    { id: "profiles", label: "Team Profiles", icon: UserCog, badge: staff.length || undefined },
    {
      id: "messages",
      label: "Internal Messaging",
      icon: MessageSquare,
      badge: messages.length || undefined,
    },
    {
      id: "tasks",
      label: "Tasks & Handoffs",
      icon: ClipboardList,
      badge: openTasksCount || undefined,
    },
    ...(userHasCapability(user, "customers")
      ? [{ id: "users" as PortalTab, label: "User Database", icon: Database }]
      : []),
    { id: "logs", label: "Activity Log", icon: Shield },
  ];

  const abhiPodStaff = staff.filter(
    (s) => s.department === "brand_marketing" || s.department === "tech_support"
  );
  const bharatPodStaff = staff.filter(
    (s) => s.department === "inventory_dispatch" || s.department === "finance_accounts"
  );
  const execStaff = staff.filter((s) => s.department === "executive");

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-charcoal">
      {/* Unified Portal Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/virsa-ghar-logo.png"
              alt="VIRSA GHAR"
              className="h-9 w-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="editorial-heading text-lg font-semibold tracking-[0.08em] leading-none">
                  VIRSA GHAR
                </p>
                <span
                  className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${currentDeptMeta.badgeCls}`}
                >
                  {currentDeptMeta.shortName}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                {user.full_name} ({user.email})
                {user.reports_to_email ? ` · Reports to ${user.reports_to_email}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            <button
              type="button"
              onClick={() => void loadPortalData()}
              className="p-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
              title="Refresh Portal Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Full Console</span>
            </Link>
            {userHasCapability(user, "website") && (
              <Link
                href="/admin/website"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-maroon/10 text-maroon hover:bg-maroon hover:text-ivory font-medium transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Website Editor</span>
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                setUser(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 text-neutral-600 hover:text-maroon transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Mobile Nav */}
        <nav className="flex lg:hidden gap-2 overflow-x-auto pb-4 mb-4 border-b border-neutral-200/80">
          {PORTAL_NAV.map((item) => {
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
          {/* Desktop Sidebar */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-3 sticky top-24">
            <div className={`${cardCls} p-2 space-y-1`}>
              {PORTAL_NAV.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      active
                        ? "bg-charcoal text-ivory shadow-xs"
                        : "text-neutral-600 hover:bg-neutral-100/80 hover:text-charcoal"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] tabular-nums ${
                          active ? "bg-ivory/20 text-ivory" : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className={`${cardCls} p-4 space-y-2 text-xs`}>
              <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-400 font-semibold">
                Your Access Scope
              </p>
              <p className="font-medium text-charcoal">{currentDeptMeta.name}</p>
              <p className="text-[11px] text-neutral-500 leading-relaxed">
                {currentDeptMeta.summary}
              </p>
            </div>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-6">
            {banner && (
              <div className="px-4 py-3 rounded-xl bg-white border border-maroon/30 text-xs text-maroon flex items-center justify-between shadow-xs">
                <span className="font-medium">{banner}</span>
                <button
                  type="button"
                  onClick={() => setBanner("")}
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
                      {currentDeptMeta.portalLabel}
                    </p>
                    <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
                      Namaste, {user.full_name}
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("workspace")}
                      className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
                    >
                      Open My Workspace →
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("messages")}
                      className="px-4 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal transition-colors"
                    >
                      Team Inbox
                    </button>
                  </div>
                </div>

                {/* Role-Tailored KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {(isExecutive || userDept === "finance_accounts") && overview && (
                    <>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Gross Sales
                        </p>
                        <p className="text-2xl font-semibold text-charcoal tabular-nums">
                          ₹{overview.summary.total_sales.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {overview.summary.total_orders} total orders
                        </p>
                      </div>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Avg Order Value
                        </p>
                        <p className="text-2xl font-semibold text-maroon tabular-nums">
                          ₹{overview.summary.avg_order_value.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {overview.summary.monthly_revenue.toLocaleString("en-IN")} this month
                        </p>
                      </div>
                    </>
                  )}

                  {overview && (
                    <div className={`${cardCls} p-5 space-y-1`}>
                      <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                        Pending Dispatch
                      </p>
                      <p className="text-2xl font-semibold text-charcoal tabular-nums">
                        {overview.summary.pending_orders}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {overview.summary.todays_orders} received today
                      </p>
                    </div>
                  )}

                  {overview && (
                    <div className={`${cardCls} p-5 space-y-1`}>
                      <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                        Low-Stock Variants
                      </p>
                      <p className="text-2xl font-semibold text-amber-700 tabular-nums">
                        {overview.lowStock.length}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Sizes at or below threshold
                      </p>
                    </div>
                  )}

                  {(userDept === "brand_marketing" || userDept === "tech_support" || isExecutive) && (
                    <div className={`${cardCls} p-5 space-y-1`}>
                      <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                        Support &amp; Growth
                      </p>
                      <p className="text-2xl font-semibold text-charcoal tabular-nums">
                        {enquiries.filter((e) => e.status === "new").length}
                        <span className="text-xs font-normal text-neutral-400 ml-1.5">
                          new enquiries
                        </span>
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {subscribersCount} newsletter · {coupons.length} coupons
                      </p>
                    </div>
                  )}

                  <div className={`${cardCls} p-5 space-y-1`}>
                    <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                      Open Team Tasks
                    </p>
                    <p className="text-2xl font-semibold text-charcoal tabular-nums">
                      {openTasksCount}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {staff.length} active staff profiles
                    </p>
                  </div>
                </div>

                {/* Pinned Announcements & Open Department Tasks */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                        <Pin className="w-4 h-4 text-maroon" />
                        Pinned Team Notices
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab("messages")}
                        className="text-xs text-maroon hover:underline"
                      >
                        Open Messaging →
                      </button>
                    </div>
                    {pinnedMessages.length === 0 ? (
                      <p className="text-xs text-neutral-500">
                        No pinned announcements yet. Pin key notes in Internal Messaging.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {pinnedMessages.map((m) => (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-1"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-charcoal">
                                {m.subject || m.sender_name}
                              </span>
                              <span className="text-neutral-400">#{m.channel}</span>
                            </div>
                            <p className="text-xs text-neutral-600 leading-relaxed">{m.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-gold-dark" />
                        Priority Tasks &amp; Handoffs
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab("tasks")}
                        className="text-xs text-maroon hover:underline"
                      >
                        View All Tasks →
                      </button>
                    </div>
                    {tasks.filter((t) => t.status !== "done").length === 0 ? (
                      <p className="text-xs text-neutral-500">
                        All tasks complete! Assign new handoffs from the Tasks tab.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {tasks
                          .filter((t) => t.status !== "done")
                          .slice(0, 5)
                          .map((t) => (
                            <div
                              key={t.id}
                              className="p-3 rounded-xl border border-neutral-200 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-charcoal truncate">{t.title}</p>
                                <p className="text-[11px] text-neutral-500">
                                  {DEPARTMENT_CONFIG[t.department]?.shortName} · {t.priority}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleUpdateTaskStatus(t.id, "done")}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-[11px] font-medium shrink-0 transition-colors"
                              >
                                Mark Done
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. DEPARTMENT WORKSPACES */}
            {tab === "workspace" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Role-Scoped Operations
                    </p>
                    <h1 className="editorial-heading text-3xl font-medium">
                      {DEPARTMENT_CONFIG[activeDeptView].portalLabel}
                    </h1>
                  </div>

                  {isExecutive && (
                    <div className="flex flex-wrap gap-1.5 bg-white border border-neutral-200 rounded-xl p-1">
                      {DEPARTMENT_LIST.map((d) => (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setActiveDeptView(d.key as WorkspaceDept)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            activeDeptView === d.key
                              ? "bg-charcoal text-ivory"
                              : "text-neutral-600 hover:text-charcoal"
                          }`}
                        >
                          {d.shortName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* BRAND & MARKETING DESK */}
                {activeDeptView === "brand_marketing" && (
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <Link
                        href="/admin/website"
                        className={`${cardCls} p-5 hover:border-maroon transition-colors space-y-2`}
                      >
                        <Globe className="w-5 h-5 text-maroon" />
                        <p className="font-semibold text-sm">Website Content Editor</p>
                        <p className="text-xs text-neutral-500">
                          Edit Hero image, slogans, Heritage story, Occasion cards &amp; Policies.
                        </p>
                      </Link>
                      <Link
                        href="/admin?tab=products"
                        className={`${cardCls} p-5 hover:border-maroon transition-colors space-y-2`}
                      >
                        <Megaphone className="w-5 h-5 text-gold-dark" />
                        <p className="font-semibold text-sm">Catalog &amp; Photos</p>
                        <p className="text-xs text-neutral-500">
                          Manage {products.length} juttis, photography &amp; SEO descriptions.
                        </p>
                      </Link>
                      <div className={`${cardCls} p-5 space-y-2`}>
                        <Users className="w-5 h-5 text-emerald-700" />
                        <p className="font-semibold text-sm">Newsletter Audience</p>
                        <p className="text-2xl font-semibold tabular-nums">{subscribersCount}</p>
                        <p className="text-xs text-neutral-500">Consented email subscribers</p>
                      </div>
                    </div>

                    {/* Quick Product Highlight Badges */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold">Homepage Merchandising Badges</h2>
                      <div className="divide-y divide-neutral-100">
                        {products.slice(0, 8).map((p) => (
                          <div
                            key={p.id}
                            className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={p.images[0]?.url || "/images/demo/prod-maroon-phulkari.jpg"}
                                alt={p.name}
                                className="w-10 h-10 rounded-lg object-cover bg-cream"
                              />
                              <div>
                                <p className="font-medium text-charcoal">{p.name}</p>
                                <p className="text-[11px] text-neutral-500">
                                  {p.category_name} · ₹{p.selling_price_inr.toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              {(
                                [
                                  ["is_bestseller", "Bestseller"],
                                  ["is_new_arrival", "New"],
                                  ["is_featured", "Featured"],
                                ] as const
                              ).map(([field, lbl]) => (
                                <button
                                  key={field}
                                  type="button"
                                  onClick={() => void handleToggleProductBadge(p, field)}
                                  className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                                    p[field]
                                      ? "bg-maroon text-ivory border-maroon"
                                      : "bg-[#FAF8F4] text-neutral-500 border-neutral-200 hover:border-charcoal"
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Coupons Desk */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold flex items-center gap-2">
                        <Tag className="w-4 h-4 text-maroon" />
                        Campaign Coupons ({coupons.length})
                      </h2>
                      <form onSubmit={handleCreateCoupon} className="grid sm:grid-cols-5 gap-2">
                        <input
                          required
                          placeholder="CODE (e.g. EID15)"
                          value={newCouponCode}
                          onChange={(e) => setNewCouponCode(e.target.value)}
                          className={inputCls}
                        />
                        <select
                          value={newCouponType}
                          onChange={(e) =>
                            setNewCouponType(e.target.value as "percentage" | "fixed")
                          }
                          className={inputCls}
                        >
                          <option value="percentage">Percentage %</option>
                          <option value="fixed">Flat ₹ Off</option>
                        </select>
                        <input
                          type="number"
                          required
                          placeholder="Value"
                          value={newCouponValue}
                          onChange={(e) => setNewCouponValue(e.target.value)}
                          className={inputCls}
                        />
                        <input
                          type="number"
                          required
                          placeholder="Min Order ₹"
                          value={newCouponMin}
                          onChange={(e) => setNewCouponMin(e.target.value)}
                          className={inputCls}
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
                        >
                          Create Code
                        </button>
                      </form>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {coupons.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200 flex items-center justify-between text-xs"
                          >
                            <div>
                              <p className="font-semibold text-charcoal">{c.code}</p>
                              <p className="text-[11px] text-neutral-500">
                                {c.discount_type === "percentage"
                                  ? `${c.discount_value}% off`
                                  : `₹${c.discount_value} off`}{" "}
                                · Min ₹{c.min_order_inr} · Used {c.used_count}×
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                c.is_active
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-neutral-200 text-neutral-600"
                              }`}
                            >
                              {c.is_active ? "Active" : "Paused"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <AdminAnalyticsTab />
                  </div>
                )}

                {/* TECH & SUPPORT DESK */}
                {activeDeptView === "tech_support" && (
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <Wrench className="w-5 h-5 text-sky-700" />
                        <p className="text-sm font-semibold pt-1">Customer Enquiries</p>
                        <p className="text-2xl font-semibold tabular-nums">{enquiries.length}</p>
                        <p className="text-[11px] text-neutral-500">
                          {enquiries.filter((e) => e.status === "new").length} awaiting response
                        </p>
                      </div>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                        <p className="text-sm font-semibold pt-1">Customer Reviews</p>
                        <p className="text-2xl font-semibold tabular-nums">{reviews.length}</p>
                        <p className="text-[11px] text-neutral-500">
                          {reviews.filter((r) => r.status === "pending").length} pending approval
                        </p>
                      </div>
                      <Link
                        href="/admin?tab=settings"
                        className={`${cardCls} p-5 hover:border-charcoal transition-colors space-y-1`}
                      >
                        <SlidersHorizontal className="w-5 h-5 text-maroon" />
                        <p className="text-sm font-semibold pt-1">Store &amp; API Settings</p>
                        <p className="text-xs text-neutral-500">
                          Configure WhatsApp number, email, policies &amp; integrations →
                        </p>
                      </Link>
                    </div>

                    {/* Support Inbox */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold">Contact &amp; Support Inbox</h2>
                      {enquiries.length === 0 ? (
                        <p className="text-xs text-neutral-500">No support enquiries yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {enquiries.map((e) => (
                            <div
                              key={e.id}
                              className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200 flex flex-wrap justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 max-w-xl">
                                <p className="font-semibold text-charcoal">
                                  {e.subject}{" "}
                                  <span className="font-normal text-neutral-500">
                                    — {e.name} ({e.email})
                                  </span>
                                </p>
                                <p className="text-neutral-600">{e.message}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <select
                                  value={e.status}
                                  onChange={async (ev) => {
                                    await fetch("/api/admin/enquiries", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ id: e.id, status: ev.target.value }),
                                    });
                                    void loadPortalData();
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs"
                                >
                                  <option value="new">New</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="resolved">Resolved</option>
                                </select>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Reviews Moderation */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold">Verified Review Moderation</h2>
                      {reviews.length === 0 ? (
                        <p className="text-xs text-neutral-500">No submitted reviews yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {reviews.map((r) => (
                            <div
                              key={r.id}
                              className="p-4 rounded-xl border border-neutral-200 flex flex-wrap justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 max-w-xl">
                                <p className="font-semibold">
                                  {r.author_name} · {r.rating}★ on {r.product_name}
                                </p>
                                <p className="text-neutral-600">{r.comment}</p>
                              </div>
                              <div className="flex gap-2 items-center">
                                {(["approved", "hidden"] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={async () => {
                                      await fetch("/api/admin/reviews", {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ id: r.id, status: st }),
                                      });
                                      void loadPortalData();
                                    }}
                                    className={`px-2.5 py-1 rounded-lg border text-[11px] capitalize ${
                                      r.status === st
                                        ? "bg-charcoal text-ivory border-charcoal"
                                        : "bg-white border-neutral-200"
                                    }`}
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

                    <AdminAnalyticsTab />
                  </div>
                )}

                {/* INVENTORY & DISPATCH DESK */}
                {activeDeptView === "inventory_dispatch" && (
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <Truck className="w-5 h-5 text-emerald-700" />
                        <p className="text-sm font-semibold pt-1">Ready to Pack / Ship</p>
                        <p className="text-2xl font-semibold tabular-nums">
                          {overview?.summary.pending_orders || 0}
                        </p>
                      </div>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                        <p className="text-sm font-semibold pt-1">Low-Stock Alerts</p>
                        <p className="text-2xl font-semibold tabular-nums">
                          {overview?.lowStock.length || 0}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {backInStockCount} back-in-stock waitlists
                        </p>
                      </div>
                      <a
                        href="/api/admin/export?type=inventory"
                        className={`${cardCls} p-5 hover:border-charcoal transition-colors flex flex-col justify-between`}
                      >
                        <Download className="w-5 h-5 text-maroon" />
                        <div>
                          <p className="text-sm font-semibold">Export Inventory CSV</p>
                          <p className="text-[11px] text-neutral-500">
                            Full SKU &amp; size-wise stock sheet
                          </p>
                        </div>
                      </a>
                    </div>

                    {/* Dispatch Queue */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold flex items-center gap-2">
                          <PackageCheck className="w-4 h-4 text-emerald-700" />
                          Dispatch &amp; Tracking Queue ({orders.length})
                        </h2>
                        <input
                          type="search"
                          placeholder="Search order # or customer..."
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-[#FAF8F4] text-xs w-56"
                        />
                      </div>

                      {filteredOrders.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-6 text-center">
                          No orders awaiting dispatch right now.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {filteredOrders.slice(0, 25).map((o) => {
                            const draft = dispatchInputs[o.id] || {
                              tracking: o.tracking_number || "",
                              courier: o.shipping_partner || "Shiprocket",
                              status: o.order_status,
                            };
                            return (
                              <div
                                key={o.id}
                                className="p-4 rounded-xl bg-[#FAF8F4] border border-neutral-200 space-y-3 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <span className="font-semibold text-charcoal">
                                      {o.order_number}
                                    </span>{" "}
                                    · {o.customer_name} · {o.shipping_address.city},{" "}
                                    {o.shipping_address.pin_code}
                                  </div>
                                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-neutral-200 font-medium">
                                    {o.order_status}
                                  </span>
                                </div>
                                <div className="grid sm:grid-cols-4 gap-2">
                                  <select
                                    value={draft.status}
                                    onChange={(e) =>
                                      setDispatchInputs((prev) => ({
                                        ...prev,
                                        [o.id]: { ...draft, status: e.target.value },
                                      }))
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white"
                                  >
                                    {[
                                      "Processing",
                                      "Packed",
                                      "Shipped",
                                      "Out for Delivery",
                                      "Delivered",
                                    ].map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    placeholder="Courier (Shiprocket / Delhivery)"
                                    value={draft.courier}
                                    onChange={(e) =>
                                      setDispatchInputs((prev) => ({
                                        ...prev,
                                        [o.id]: { ...draft, courier: e.target.value },
                                      }))
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white"
                                  />
                                  <input
                                    placeholder="AWB / Tracking ID"
                                    value={draft.tracking}
                                    onChange={(e) =>
                                      setDispatchInputs((prev) => ({
                                        ...prev,
                                        [o.id]: { ...draft, tracking: e.target.value },
                                      }))
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleUpdateOrder(o.id, {
                                        order_status: draft.status,
                                        shipping_partner: draft.courier,
                                        tracking_number: draft.tracking,
                                      })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-charcoal text-ivory hover:bg-maroon font-medium transition-colors"
                                  >
                                    Update Dispatch
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Size-Wise Stock Matrix */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold flex items-center gap-2">
                        <Boxes className="w-4 h-4 text-maroon" />
                        Size-Wise Inventory Matrix (Sizes 3–10)
                      </h2>
                      <div className="space-y-4">
                        {products.map((p) => (
                          <div
                            key={p.id}
                            className="p-4 rounded-xl border border-neutral-200/80 space-y-2.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <p className="font-semibold text-charcoal">
                                {p.name} <span className="text-neutral-400">({p.sku})</span>
                              </p>
                              <span className="tabular-nums text-neutral-500">
                                Total: {p.total_stock} pairs
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {p.variants.map((v) => (
                                <div
                                  key={v.id}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                                    v.stock_quantity <= v.low_stock_threshold
                                      ? "bg-amber-50 border-amber-300"
                                      : "bg-[#FAF8F4] border-neutral-200"
                                  }`}
                                >
                                  <span className="font-medium">Sz {v.size}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleAdjustStock(p, v.id, v.stock_quantity - 1)
                                    }
                                    className="w-5 h-5 rounded bg-white border border-neutral-200 hover:border-charcoal text-center leading-none"
                                  >
                                    -
                                  </button>
                                  <span className="tabular-nums font-semibold w-5 text-center">
                                    {v.stock_quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleAdjustStock(p, v.id, v.stock_quantity + 1)
                                    }
                                    className="w-5 h-5 rounded bg-white border border-neutral-200 hover:border-charcoal text-center leading-none"
                                  >
                                    +
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* FINANCE & ACCOUNTS DESK */}
                {activeDeptView === "finance_accounts" && (
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-4 gap-4">
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <IndianRupee className="w-4 h-4 text-emerald-700" />
                        <p className="text-[11px] uppercase tracking-wider text-neutral-500 pt-1">
                          Total Revenue
                        </p>
                        <p className="text-2xl font-semibold tabular-nums">
                          ₹{(overview?.summary.total_sales || 0).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Monthly Revenue
                        </p>
                        <p className="text-2xl font-semibold tabular-nums text-maroon">
                          ₹{(overview?.summary.monthly_revenue || 0).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className={`${cardCls} p-5 space-y-1`}>
                        <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Cancelled Orders
                        </p>
                        <p className="text-2xl font-semibold tabular-nums">
                          {overview?.summary.cancelled_orders || 0}
                        </p>
                      </div>
                      <a
                        href="/api/admin/export?type=orders"
                        className={`${cardCls} p-5 hover:border-charcoal transition-colors flex flex-col justify-between`}
                      >
                        <Download className="w-5 h-5 text-maroon" />
                        <div>
                          <p className="text-sm font-semibold">Orders Ledger CSV</p>
                          <p className="text-[11px] text-neutral-500">CA &amp; GST accounting sheet</p>
                        </div>
                      </a>
                    </div>

                    {/* Payment & Refund Ledger */}
                    <div className={`${cardCls} p-6 space-y-4`}>
                      <h2 className="text-sm font-semibold">
                        Order Settlement &amp; Refund Ledger
                      </h2>
                      {orders.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-6 text-center">
                          No orders recorded yet.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-neutral-100 text-[11px] uppercase tracking-wider text-neutral-400 text-left">
                                <th className="py-2 pr-3">Order</th>
                                <th className="py-2 px-2">Customer</th>
                                <th className="py-2 px-2">Method</th>
                                <th className="py-2 px-2">Payment</th>
                                <th className="py-2 px-2 text-right">Amount</th>
                                <th className="py-2 pl-3 text-right">Finance Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                              {orders.map((o) => (
                                <tr key={o.id} className="hover:bg-[#FAF8F4]">
                                  <td className="py-2.5 pr-3 font-medium">{o.order_number}</td>
                                  <td className="py-2.5 px-2 text-neutral-600">{o.customer_name}</td>
                                  <td className="py-2.5 px-2 uppercase text-[11px]">
                                    {o.payment_method}
                                  </td>
                                  <td className="py-2.5 px-2">{o.payment_status}</td>
                                  <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                                    ₹{o.total_inr.toLocaleString("en-IN")}
                                  </td>
                                  <td className="py-2.5 pl-3 text-right space-x-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateOrder(o.id, {
                                          payment_status: "paid",
                                        })
                                      }
                                      className="px-2 py-1 rounded border border-neutral-200 hover:border-emerald-600 text-[11px]"
                                    >
                                      Mark Paid
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateOrder(o.id, {
                                          order_status: "Refunded",
                                          payment_status: "refunded",
                                        })
                                      }
                                      className="px-2 py-1 rounded border border-neutral-200 hover:border-maroon text-maroon text-[11px]"
                                    >
                                      Refund
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. ORGANISATION CHART */}
            {tab === "org" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Company Hierarchy
                  </p>
                  <h1 className="editorial-heading text-3xl font-medium">
                    VIRSA GHAR Organisation Chart
                  </h1>
                </div>

                {/* Executive Top Tier */}
                <div className={`${cardCls} p-6 bg-gradient-to-br from-white to-[#FAF8F4]`}>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-maroon font-semibold text-center mb-4">
                    Co-Founders · Executive Leadership
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {[
                      {
                        name: "Abhi",
                        email: "abhi@virsaghar.shop",
                        title: "Co-Founder — Brand, Tech & Growth",
                        depts: ["Brand and Marketing", "Tech and Support"],
                      },
                      {
                        name: "Bharat",
                        email: "bharat@virsaghar.shop",
                        title: "Co-Founder — Operations, Dispatch & Finance",
                        depts: ["Inventory and Dispatch", "Finance and Accounts"],
                      },
                    ].map((cf) => (
                      <div
                        key={cf.email}
                        className="p-5 rounded-2xl bg-white border-2 border-maroon/25 space-y-2 shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="editorial-heading text-2xl font-semibold text-charcoal">
                              {cf.name}
                            </p>
                            <p className="text-xs text-neutral-500">{cf.email}</p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-maroon text-ivory text-[10px] uppercase tracking-wider font-medium">
                            Co-Founder
                          </span>
                        </div>
                        <p className="text-xs text-charcoal/80">{cf.title}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {cf.depts.map((dn) => (
                            <span
                              key={dn}
                              className="px-2 py-0.5 rounded bg-[#FAF8F4] border border-neutral-200 text-[11px] text-charcoal"
                            >
                              Leads: {dn}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Department Pods Under Each Co-Founder */}
                <div className="grid lg:grid-cols-2 gap-6">
                  {/* Abhi's Pod */}
                  <div className="space-y-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 font-semibold px-1">
                      Under Abhi (Growth &amp; Digital Pod)
                    </p>
                    {[DEPARTMENT_CONFIG.brand_marketing, DEPARTMENT_CONFIG.tech_support].map(
                      (dept) => {
                        const members = abhiPodStaff.filter((s) => s.department === dept.key);
                        return (
                          <div key={dept.key} className={`${cardCls} p-5 space-y-3`}>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium mb-1.5 ${dept.badgeCls}`}
                                >
                                  {dept.shortName}
                                </span>
                                <h3 className="font-semibold text-sm text-charcoal">{dept.name}</h3>
                                <p className="text-xs text-neutral-500">{dept.email}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedChannel(dept.key.replace("_", "-"));
                                  setTab("messages");
                                }}
                                className="px-3 py-1.5 rounded-lg border border-neutral-200 text-[11px] hover:border-maroon hover:text-maroon transition-colors"
                              >
                                Message
                              </button>
                            </div>
                            <ul className="space-y-1 text-xs text-neutral-600 list-disc pl-4">
                              {dept.responsibilities.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                            <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-2">
                              {members.map((m) => (
                                <span
                                  key={m.user_id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[11px]"
                                >
                                  <UserCheck className="w-3 h-3 text-emerald-700" />
                                  {m.full_name} ({m.email})
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* Bharat's Pod */}
                  <div className="space-y-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-neutral-500 font-semibold px-1">
                      Under Bharat (Operations &amp; Finance Pod)
                    </p>
                    {[DEPARTMENT_CONFIG.inventory_dispatch, DEPARTMENT_CONFIG.finance_accounts].map(
                      (dept) => {
                        const members = bharatPodStaff.filter((s) => s.department === dept.key);
                        return (
                          <div key={dept.key} className={`${cardCls} p-5 space-y-3`}>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium mb-1.5 ${dept.badgeCls}`}
                                >
                                  {dept.shortName}
                                </span>
                                <h3 className="font-semibold text-sm text-charcoal">{dept.name}</h3>
                                <p className="text-xs text-neutral-500">{dept.email}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedChannel(dept.key.replace("_", "-"));
                                  setTab("messages");
                                }}
                                className="px-3 py-1.5 rounded-lg border border-neutral-200 text-[11px] hover:border-maroon hover:text-maroon transition-colors"
                              >
                                Message
                              </button>
                            </div>
                            <ul className="space-y-1 text-xs text-neutral-600 list-disc pl-4">
                              {dept.responsibilities.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                            <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-2">
                              {members.map((m) => (
                                <span
                                  key={m.user_id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[11px]"
                                >
                                  <UserCheck className="w-3 h-3 text-emerald-700" />
                                  {m.full_name} ({m.email})
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4. TEAM PROFILES & ACCESS CONTROL */}
            {tab === "profiles" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Sorted Department Accounts
                    </p>
                    <h1 className="editorial-heading text-3xl font-medium">
                      Team Profiles &amp; Access
                    </h1>
                  </div>
                  {isExecutive && (
                    <button
                      type="button"
                      onClick={() => setShowAddStaff((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Staff Profile</span>
                    </button>
                  )}
                </div>

                {showAddStaff && isExecutive && (
                  <form
                    onSubmit={handleCreateStaff}
                    className={`${cardCls} p-6 space-y-4 border-maroon/30`}
                  >
                    <h2 className="text-sm font-semibold">Provision New Department Profile</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <input
                        required
                        placeholder="Full Name"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="email"
                        required
                        placeholder="work-email@virsaghar.shop"
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Password (8+ chars)"
                        value={newStaffPassword}
                        onChange={(e) => setNewStaffPassword(e.target.value)}
                        className={inputCls}
                      />
                      <select
                        value={newStaffDept}
                        onChange={(e) => setNewStaffDept(e.target.value as WorkspaceDept)}
                        className={inputCls}
                      >
                        {DEPARTMENT_LIST.map((d) => (
                          <option key={d.key} value={d.key}>
                            {d.name} (Reports to {d.podLeader})
                          </option>
                        ))}
                      </select>
                      <input
                        placeholder="Role Title (e.g. Packaging Executive)"
                        value={newStaffTitle}
                        onChange={(e) => setNewStaffTitle(e.target.value)}
                        className={inputCls}
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark"
                      >
                        Create &amp; Grant Portal Access
                      </button>
                    </div>
                  </form>
                )}

                {editingStaff && isExecutive && (
                  <form
                    onSubmit={handleUpdateStaff}
                    className={`${cardCls} p-6 space-y-4 border-charcoal/30`}
                  >
                    <div className="flex justify-between items-center">
                      <h2 className="text-sm font-semibold">
                        Edit Access: {editingStaff.full_name} ({editingStaff.email})
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingStaff(null)}
                        className="text-neutral-400 hover:text-charcoal"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      {editingStaff.role !== "admin" && (
                        <select
                          value={editStaffDept}
                          onChange={(e) => setEditStaffDept(e.target.value as DepartmentKey)}
                          className={inputCls}
                        >
                          {DEPARTMENT_LIST.map((d) => (
                            <option key={d.key} value={d.key}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        placeholder="Job Title"
                        value={editStaffTitle}
                        onChange={(e) => setEditStaffTitle(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="password"
                        placeholder="New Password (leave blank to keep)"
                        value={editStaffPassword}
                        onChange={(e) => setEditStaffPassword(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon"
                    >
                      Save Changes
                    </button>
                  </form>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  {[...execStaff, ...abhiPodStaff, ...bharatPodStaff].map((m) => {
                    const meta = DEPARTMENT_CONFIG[m.department] || DEPARTMENT_CONFIG.executive;
                    return (
                      <div key={m.user_id} className={`${cardCls} p-5 space-y-3`}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${meta.badgeCls}`}
                              >
                                {meta.shortName}
                              </span>
                              {!m.is_active && (
                                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px]">
                                  Paused
                                </span>
                              )}
                            </div>
                            <h3 className="font-semibold text-base text-charcoal mt-1.5">
                              {m.full_name}
                            </h3>
                            <p className="text-xs text-neutral-500">{m.email}</p>
                            <p className="text-[11px] text-charcoal/80 mt-0.5">{m.job_title}</p>
                          </div>
                          {isExecutive && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStaff(m);
                                  setEditStaffDept(m.department);
                                  setEditStaffTitle(m.job_title);
                                  setEditStaffPassword("");
                                }}
                                className="px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] hover:border-charcoal"
                              >
                                Edit
                              </button>
                              {m.role !== "admin" && (
                                <button
                                  type="button"
                                  onClick={() => void handleToggleStaffActive(m)}
                                  className="px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] hover:border-maroon text-maroon"
                                >
                                  {m.is_active ? "Pause" : "Enable"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500">
                          <span>
                            {m.reports_to_email
                              ? `Reports to ${m.reports_to_email}`
                              : "Co-Founder / Top Level"}
                          </span>
                          <span>
                            {m.last_seen_at
                              ? `Active ${m.last_seen_at.slice(0, 10)}`
                              : "Ready"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. INTERNAL MESSAGING */}
            {tab === "messages" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Internal Communication Hub
                  </p>
                  <h1 className="editorial-heading text-3xl font-medium">Team Messaging</h1>
                </div>

                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  {/* Channels List */}
                  <div className={`${cardCls} lg:col-span-4 p-3 space-y-1`}>
                    {CHANNELS.map((ch) => {
                      const count = messages.filter((m) => m.channel === ch.id).length;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setSelectedChannel(ch.id)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-left transition-colors ${
                            selectedChannel === ch.id
                              ? "bg-charcoal text-ivory"
                              : "text-neutral-600 hover:bg-[#FAF8F4]"
                          }`}
                        >
                          <span className="truncate">{ch.label}</span>
                          {count > 0 && (
                            <span className="text-[10px] tabular-nums opacity-75">{count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Channel Thread + Composer */}
                  <div className={`${cardCls} lg:col-span-8 p-6 space-y-5`}>
                    <form onSubmit={handleSendMessage} className="space-y-3 pb-5 border-b border-neutral-100">
                      <div className="flex flex-wrap gap-2">
                        <input
                          placeholder="Subject / Order # (optional)"
                          value={msgSubject}
                          onChange={(e) => setMsgSubject(e.target.value)}
                          className={`${inputCls} flex-1 min-w-[180px]`}
                        />
                        <select
                          value={msgPriority}
                          onChange={(e) =>
                            setMsgPriority(e.target.value as "normal" | "urgent" | "handoff")
                          }
                          className="px-3 py-2 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs"
                        >
                          <option value="normal">Normal</option>
                          <option value="handoff">Department Handoff</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <textarea
                          rows={2}
                          required
                          placeholder={`Message ${
                            CHANNELS.find((c) => c.id === selectedChannel)?.label
                          }...`}
                          value={msgBody}
                          onChange={(e) => setMsgBody(e.target.value)}
                          className={`${inputCls} flex-1`}
                        />
                        <button
                          type="submit"
                          disabled={sendingMsg}
                          className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark inline-flex items-center gap-1.5 self-end"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send</span>
                        </button>
                      </div>
                    </form>

                    {channelMessages.length === 0 ? (
                      <p className="text-xs text-neutral-500 text-center py-6">
                        No messages in this channel yet. Start the thread above.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {channelMessages.map((m) => (
                          <div
                            key={m.id}
                            className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                              m.priority === "urgent"
                                ? "bg-red-50/70 border-red-200"
                                : m.priority === "handoff"
                                ? "bg-amber-50/70 border-amber-200"
                                : "bg-[#FAF8F4] border-neutral-200/80"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-charcoal">
                                  {m.sender_name}
                                </span>
                                <span className="text-[11px] text-neutral-500">
                                  {DEPARTMENT_CONFIG[m.sender_department]?.shortName}
                                </span>
                                {m.priority !== "normal" && (
                                  <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px] uppercase font-semibold">
                                    {m.priority}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePin(m)}
                                  className={`p-1 rounded ${
                                    m.is_pinned ? "text-maroon" : "text-neutral-400 hover:text-charcoal"
                                  }`}
                                  title={m.is_pinned ? "Unpin" : "Pin Notice"}
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] text-neutral-400 tabular-nums">
                                  {m.created_at.slice(0, 16).replace("T", " ")}
                                </span>
                              </div>
                            </div>
                            {m.subject && <p className="font-semibold text-charcoal">{m.subject}</p>}
                            <p className="text-neutral-700 leading-relaxed whitespace-pre-wrap">
                              {m.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 6. TASKS & HANDOFF BOARD */}
            {tab === "tasks" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Cross-Team Workflow
                  </p>
                  <h1 className="editorial-heading text-3xl font-medium">
                    Tasks &amp; Department Handoffs
                  </h1>
                </div>

                <form onSubmit={handleCreateTask} className={`${cardCls} p-6 space-y-3`}>
                  <h2 className="text-sm font-semibold">Assign New Task / Handoff</h2>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder="Task title (e.g. Restock Size 7 Crimson Bridal)"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className={`${inputCls} sm:col-span-2`}
                    />
                    <select
                      value={taskDept}
                      onChange={(e) => setTaskDept(e.target.value as DepartmentKey)}
                      className={inputCls}
                    >
                      {DEPARTMENT_LIST.map((d) => (
                        <option key={d.key} value={d.key}>
                          Assign: {d.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <input
                      placeholder="Details / Order # / Notes"
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      className={`${inputCls} sm:col-span-2`}
                    />
                    <select
                      value={taskPriority}
                      onChange={(e) =>
                        setTaskPriority(e.target.value as "low" | "normal" | "high")
                      }
                      className={inputCls}
                    >
                      <option value="normal">Normal Priority</option>
                      <option value="high">High Priority</option>
                      <option value="low">Low Priority</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-charcoal text-ivory text-xs font-medium hover:bg-maroon"
                    >
                      Create Task
                    </button>
                  </div>
                </form>

                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "all", label: "All Departments" },
                    ...DEPARTMENT_LIST.map((d) => ({ key: d.key, label: d.shortName })),
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setTaskFilterDept(f.key)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                        taskFilterDept === f.key
                          ? "bg-charcoal text-ivory border-charcoal"
                          : "bg-white border-neutral-200 text-neutral-600"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {tasks
                    .filter((t) => taskFilterDept === "all" || t.department === taskFilterDept)
                    .map((t) => (
                      <div
                        key={t.id}
                        className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                DEPARTMENT_CONFIG[t.department]?.badgeCls
                              }`}
                            >
                              {DEPARTMENT_CONFIG[t.department]?.shortName}
                            </span>
                            {t.priority === "high" && (
                              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-medium">
                                High Priority
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-sm text-charcoal">{t.title}</p>
                          {t.description && (
                            <p className="text-neutral-600">{t.description}</p>
                          )}
                          <p className="text-[11px] text-neutral-400">
                            Assigned by {t.created_by_email}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={t.status}
                            onChange={(e) =>
                              void handleUpdateTaskStatus(
                                t.id,
                                e.target.value as "open" | "in_progress" | "done"
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-[#FAF8F4] text-xs"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* 7. USER DATABASE */}
            {tab === "users" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                      Registered Storefront Shoppers
                    </p>
                    <h1 className="editorial-heading text-3xl font-medium">User Database</h1>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      placeholder="Search name, email or phone..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className={`${inputCls} pl-8`}
                    />
                  </div>
                </div>

                {!userHasCapability(user, "customers") ? (
                  <div className={`${cardCls} p-8 text-center space-y-2`}>
                    <Lock className="w-6 h-6 text-neutral-400 mx-auto" />
                    <p className="text-sm font-medium">Restricted Customer Directory</p>
                    <p className="text-xs text-neutral-500">
                      Only Co-Founders, Tech &amp; Support, and Finance &amp; Accounts can view customer profiles.
                    </p>
                  </div>
                ) : (
                  <div className={`${cardCls} p-6 overflow-x-auto`}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-neutral-100 text-[11px] uppercase tracking-wider text-neutral-400 text-left">
                          <th className="py-2 pr-3">Customer</th>
                          <th className="py-2 px-2">Contact</th>
                          <th className="py-2 px-2 text-right">Orders</th>
                          <th className="py-2 px-2 text-right">Total Spend</th>
                          <th className="py-2 pl-3 text-right">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredUsers.map((c) => (
                          <tr key={c.id} className="hover:bg-[#FAF8F4]">
                            <td className="py-2.5 pr-3 font-medium text-charcoal">
                              {c.full_name}
                            </td>
                            <td className="py-2.5 px-2 text-neutral-600">
                              <p>{c.email}</p>
                              {c.phone && <p className="text-[11px] text-neutral-400">{c.phone}</p>}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">{c.total_orders}</td>
                            <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                              ₹{c.total_spent_inr.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2.5 pl-3 text-right tabular-nums text-neutral-500">
                              {c.created_at.slice(0, 10)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 8. ACTIVITY LOG */}
            {tab === "logs" && (
              <div className="space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                    Accountability &amp; Governance
                  </p>
                  <h1 className="editorial-heading text-3xl font-medium">
                    Staff Activity Log
                  </h1>
                </div>

                <div className={`${cardCls} p-6`}>
                  {logs.length === 0 ? (
                    <p className="text-xs text-neutral-500 text-center py-6">
                      Activity events appear here as staff update orders, stock, settings, and messages.
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-100">
                      {logs.map((l) => (
                        <div
                          key={l.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-medium text-charcoal">
                              {l.actor_name}{" "}
                              <span className="text-neutral-400 font-normal">
                                ({l.actor_email})
                              </span>{" "}
                              — <span className="text-maroon">{l.action}</span>
                            </p>
                            {(l.target || l.details) && (
                              <p className="text-[11px] text-neutral-500">
                                {l.target} {l.details ? `· ${l.details}` : ""}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-neutral-400 tabular-nums">
                            {l.created_at.slice(0, 16).replace("T", " ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
