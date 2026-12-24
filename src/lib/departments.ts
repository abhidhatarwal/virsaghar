import type { DepartmentKey, StaffCapability, UserRole } from "./types";

export const ALL_CAPABILITIES: StaffCapability[] = [
  "overview",
  "analytics",
  "website",
  "products",
  "inventory",
  "orders_dispatch",
  "orders_finance",
  "orders_read",
  "customers",
  "coupons",
  "reviews",
  "enquiries",
  "settings",
  "export_inventory",
  "export_finance",
  "staff_manage",
];

export interface DepartmentDefinition {
  key: DepartmentKey;
  name: string;
  shortName: string;
  email: string;
  podLeader: "Abhi" | "Bharat Jindal" | "Board";
  vpTitle: string;
  reportsToEmail: string;
  badgeCls: string;
  summary: string;
  portalLabel: string;
  responsibilities: string[];
  capabilities: StaffCapability[];
}

export const DEPARTMENT_CONFIG: Record<DepartmentKey, DepartmentDefinition> = {
  executive: {
    key: "executive",
    name: "Co-Founders / Executive",
    shortName: "Co-Founder",
    email: "abhi@virsaghar.shop",
    podLeader: "Board",
    vpTitle: "CEO / COO",
    reportsToEmail: "",
    badgeCls: "bg-maroon text-ivory",
    summary: "Full company oversight across Brand, Tech, Inventory, Finance & Team Access.",
    portalLabel: "Executive Portal",
    responsibilities: [
      "Final business strategy, pricing & partnership decisions",
      "Cross-department oversight across all 4 functional portals",
      "Team profile provisioning, access governance & activity audit",
    ],
    capabilities: ALL_CAPABILITIES,
  },
  brand_marketing: {
    key: "brand_marketing",
    name: "Brand and Marketing",
    shortName: "Brand & Marketing",
    email: "brand@virsaghar.shop",
    podLeader: "Abhi",
    vpTitle: "VP — Brand & Marketing",
    reportsToEmail: "abhi@virsaghar.shop",
    badgeCls: "bg-amber-100 text-amber-900 border border-amber-300",
    summary: "Website storytelling, product visuals, Instagram, coupons & growth analytics.",
    portalLabel: "Brand & Marketing Portal",
    responsibilities: [
      "Homepage Hero, banners, collections & editorial copy (/admin/website)",
      "Product photography, titles, SEO descriptions & launch badges",
      "Campaign coupons, subscriber growth & traffic click analytics",
    ],
    capabilities: ["website", "products", "coupons", "analytics", "enquiries"],
  },
  tech_support: {
    key: "tech_support",
    name: "Tech and Support",
    shortName: "Tech & Support",
    email: "tech@virsaghar.shop",
    podLeader: "Abhi",
    vpTitle: "VP — Tech & Support",
    reportsToEmail: "abhi@virsaghar.shop",
    badgeCls: "bg-sky-100 text-sky-900 border border-sky-300",
    summary: "Customer care, order assistance, reviews, site performance & store diagnostics.",
    portalLabel: "Tech & Support Portal",
    responsibilities: [
      "Customer contact inbox, WhatsApp size guidance & exchange help",
      "Verified review moderation & brand responses",
      "Site Analytics funnel diagnostics, zero-result search tracking & store config",
    ],
    capabilities: [
      "analytics",
      "enquiries",
      "reviews",
      "orders_read",
      "customers",
      "settings",
    ],
  },
  inventory_dispatch: {
    key: "inventory_dispatch",
    name: "Inventory and Dispatch",
    shortName: "Inventory & Dispatch",
    email: "store@virsaghar.shop",
    podLeader: "Bharat Jindal",
    vpTitle: "VP — Inventory & Dispatch",
    reportsToEmail: "bharat@virsaghar.shop",
    badgeCls: "bg-emerald-100 text-emerald-900 border border-emerald-300",
    summary: "Size-wise stock control, order packing, courier handover & return restocking.",
    portalLabel: "Inventory & Dispatch Portal",
    responsibilities: [
      "Size 3–10 stock matrix & low-stock replenishment alerts",
      "Daily packing queue, courier AWB entry & delivery tracking updates",
      "Back-in-stock alerts & size-exchange / return stock inspection",
    ],
    capabilities: [
      "products",
      "inventory",
      "orders_dispatch",
      "orders_read",
      "enquiries",
      "export_inventory",
    ],
  },
  finance_accounts: {
    key: "finance_accounts",
    name: "Finance and Accounts",
    shortName: "Finance & Accounts",
    email: "finance@virsaghar.shop",
    podLeader: "Bharat Jindal",
    vpTitle: "VP — Finance & Accounts",
    reportsToEmail: "bharat@virsaghar.shop",
    badgeCls: "bg-violet-100 text-violet-900 border border-violet-300",
    summary: "Sales revenue, Razorpay/COD settlement, refunds, GST tax & accounting exports.",
    portalLabel: "Finance & Accounts Portal",
    responsibilities: [
      "Daily & monthly sales revenue, AOV & category revenue tracking",
      "Payment verification, COD audit, cancellations & refund approvals",
      "Shipping/tax configuration & CA accounting CSV exports",
    ],
    capabilities: [
      "overview",
      "orders_finance",
      "orders_read",
      "coupons",
      "customers",
      "export_finance",
      "settings",
    ],
  },
};

export const DEPARTMENT_LIST: DepartmentDefinition[] = [
  DEPARTMENT_CONFIG.brand_marketing,
  DEPARTMENT_CONFIG.tech_support,
  DEPARTMENT_CONFIG.inventory_dispatch,
  DEPARTMENT_CONFIG.finance_accounts,
];

export const CAPABILITY_LABELS: Record<
  StaffCapability,
  { label: string; group: string }
> = {
  overview: { label: "Executive Dashboard & Revenue Metrics", group: "Dashboard" },
  analytics: { label: "Behavioral Site Analytics & Funnel", group: "Dashboard" },
  website: { label: "Website Content & Banners Editor", group: "Storefront" },
  products: { label: "Products, Photos & Merchandising", group: "Commerce" },
  inventory: { label: "Size 3–10 Inventory & Low-Stock Control", group: "Commerce" },
  orders_dispatch: { label: "Order Fulfillment, Courier & Tracking", group: "Commerce" },
  orders_finance: { label: "Payment Verification, Refunds & Cancellations", group: "Finance" },
  orders_read: { label: "View Customer Orders", group: "Commerce" },
  customers: { label: "Customer Directory & Spend History", group: "Care" },
  coupons: { label: "Discount Coupons & Campaigns", group: "Promotions" },
  reviews: { label: "Customer Review Moderation", group: "Care" },
  enquiries: { label: "Support Inbox & Newsletter Subscribers", group: "Care" },
  settings: { label: "Store Configuration, Shipping & GST", group: "Settings" },
  export_inventory: { label: "Export Inventory CSV", group: "Exports" },
  export_finance: { label: "Export Orders & Accounting CSV", group: "Exports" },
  staff_manage: { label: "Provision Staff & Manage Role Access", group: "Executive" },
};

export function resolveCapabilities(
  role: UserRole,
  department?: DepartmentKey | null,
  customPermissions: StaffCapability[] = []
): StaffCapability[] {
  if (role === "admin") return ALL_CAPABILITIES;
  if (!department) return [];
  const base = DEPARTMENT_CONFIG[department]?.capabilities || [];
  return Array.from(new Set([...base, ...customPermissions]));
}

export function userHasCapability(
  user: {
    role: UserRole;
    department?: DepartmentKey | null;
    capabilities?: StaffCapability[];
  } | null,
  cap: StaffCapability
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!user.department) return false;
  const caps = user.capabilities || resolveCapabilities(user.role, user.department);
  return caps.includes(cap);
}

export function isStaffAccount(
  user: { role: UserRole; department?: DepartmentKey | null } | null
): boolean {
  if (!user) return false;
  return user.role === "admin" || Boolean(user.department);
}
