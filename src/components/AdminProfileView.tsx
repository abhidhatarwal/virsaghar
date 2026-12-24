"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
  Users,
} from "lucide-react";
import { ALL_CAPABILITIES, DEPARTMENT_CONFIG } from "@/lib/departments";
import type { DepartmentKey, StaffCapability } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

const CAPABILITY_LABELS: Record<StaffCapability, { label: string; group: string }> = {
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

interface ProfileDetails {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  department: DepartmentKey;
  job_title: string;
  reports_to_email: string;
  notes: string;
  last_seen_at: string;
  created_at: string;
  capabilities: StaffCapability[];
  manager: {
    full_name: string;
    email: string;
    job_title: string;
  } | null;
  direct_reports: {
    user_id: string;
    full_name: string;
    email: string;
    job_title: string;
    department: DepartmentKey;
    is_active: boolean;
  }[];
}

function formatDateNice(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function AdminProfileView({
  onProfileUpdated,
  onStatusBanner,
}: {
  onProfileUpdated: (patch: Partial<AuthUser>) => void;
  onStatusBanner: (msg: string) => void;
}) {
  const [profile, setProfile] = useState<ProfileDetails | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [notes, setNotes] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [passError, setPassError] = useState("");

  const loadProfile = useCallback(async () => {
    const res = await fetch("/api/portal/profile", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { profile: ProfileDetails };
      setProfile(d.profile);
      setFullName(d.profile.full_name || "");
      setPhone(d.profile.phone || "");
      setJobTitle(d.profile.job_title || "");
      setNotes(d.profile.notes || "");
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          notes,
          ...(profile?.role === "admin" ? { job_title: jobTitle } : {}),
        }),
      });
      const d = (await res.json()) as { error?: string };
      if (res.ok) {
        onProfileUpdated({
          full_name: fullName.trim(),
          ...(profile?.role === "admin" ? { job_title: jobTitle.trim() } : {}),
        });
        onStatusBanner("Profile information updated cleanly.");
        void loadProfile();
      } else {
        onStatusBanner(d.error || "Unable to update profile.");
      }
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError("");
    if (newPassword.length < 8) {
      setPassError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError("Passwords do not match.");
      return;
    }
    setSavingPass(true);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: newPassword }),
      });
      const d = (await res.json()) as { error?: string };
      if (res.ok) {
        setNewPassword("");
        setConfirmPassword("");
        onStatusBanner("Password updated successfully.");
      } else {
        setPassError(d.error || "Unable to change password.");
      }
    } finally {
      setSavingPass(false);
    }
  };

  if (!profile) {
    return (
      <div className={`${cardCls} p-12 text-center text-xs text-neutral-500`}>
        Loading your profile...
      </div>
    );
  }

  const deptMeta = DEPARTMENT_CONFIG[profile.department] || DEPARTMENT_CONFIG.executive;
  const displayTitle =
    profile.job_title ||
    (profile.email.toLowerCase() === "abhi@virsaghar.shop"
      ? "CEO"
      : profile.email.toLowerCase() === "bharat@virsaghar.shop"
      ? "COO"
      : deptMeta.vpTitle);

  return (
    <div className="space-y-6">
      {/* Top Executive Identity Banner */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="h-20 bg-gradient-to-r from-[#26231F] via-[#4A2026] to-[#762F38]" />
        <div className="px-6 pb-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-9">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-md border border-neutral-200 shrink-0">
                <div className="w-full h-full rounded-xl bg-maroon text-ivory flex items-center justify-center text-2xl font-semibold">
                  {profile.full_name.slice(0, 1).toUpperCase()}
                </div>
              </div>
              <div className="pt-10 sm:pt-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="editorial-heading text-3xl sm:text-4xl font-medium text-charcoal leading-none">
                    {profile.full_name}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-maroon text-ivory text-[11px] font-medium">
                    {displayTitle}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-neutral-400" />
                    {profile.email}
                  </span>
                  {profile.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-neutral-400" />
                      {profile.phone}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Active Account
              </span>
              <span className={`px-3 py-1.5 rounded-xl font-medium ${deptMeta.badgeCls}`}>
                {deptMeta.name}
              </span>
            </div>
          </div>

          {/* Key Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-neutral-100 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> Designation
              </p>
              <p className="font-semibold text-charcoal mt-1">{displayTitle}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Building2 className="w-3 h-3" /> Department
              </p>
              <p className="font-semibold text-charcoal mt-1">{deptMeta.name}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Member Since
              </p>
              <p className="font-semibold text-charcoal mt-1">
                {formatDateNice(profile.created_at)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-neutral-200/70">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Last Active
              </p>
              <p className="font-semibold text-charcoal mt-1">
                {profile.last_seen_at ? formatDateNice(profile.last_seen_at) : "Today"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Reporting Line, Direct Reports & Permissions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Reporting Structure */}
          <div className={`${cardCls} p-6 space-y-4 text-xs`}>
            <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
              <Users className="w-4 h-4 text-maroon" />
              Reporting Structure &amp; Team
            </h2>

            {profile.manager ? (
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-neutral-200/80 space-y-1">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Reports Directly To
                </p>
                <p className="font-semibold text-sm text-charcoal">
                  {profile.manager.full_name} ·{" "}
                  <span className="text-maroon">{profile.manager.job_title}</span>
                </p>
                <p className="text-[11px] text-neutral-500">{profile.manager.email}</p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-neutral-200/80">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Leadership Level
                </p>
                <p className="font-semibold text-sm text-charcoal mt-0.5">
                  Executive Leadership · VIRSA GHAR
                </p>
              </div>
            )}

            {profile.direct_reports.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                  Departments &amp; Direct Reports ({profile.direct_reports.length})
                </p>
                <div className="space-y-2">
                  {profile.direct_reports.map((dr) => (
                    <div
                      key={dr.user_id}
                      className="p-3 rounded-xl border border-neutral-200/80 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-charcoal truncate">{dr.full_name}</p>
                        <p className="text-[11px] text-maroon truncate">{dr.job_title}</p>
                        <p className="text-[10px] text-neutral-400 truncate">{dr.email}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                          dr.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {dr.is_active ? "Active" : "Paused"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Portal Access & Capabilities Matrix */}
          <div className={`${cardCls} p-6 space-y-3.5 text-xs`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Portal Access Scope
              </h2>
              <span className="text-[11px] text-neutral-400 tabular-nums">
                {profile.capabilities.length}/{ALL_CAPABILITIES.length} enabled
              </span>
            </div>

            <div className="divide-y divide-neutral-100">
              {profile.capabilities.map((cap) => {
                const info = CAPABILITY_LABELS[cap];
                return (
                  <div key={cap} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-charcoal font-medium">
                      {info?.label || cap}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                      Allowed
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Edit Personal Info + Password Update */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSaveInfo} className={`${cardCls} p-6 space-y-4 text-xs`}>
            <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-maroon" />
              Personal &amp; Contact Information
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">Full Name</span>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">Work Email</span>
                <input
                  disabled
                  value={profile.email}
                  className={`${inputCls} opacity-70 cursor-not-allowed`}
                />
              </label>
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">Phone / WhatsApp</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">Designation</span>
                {profile.role === "admin" ? (
                  <input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className={inputCls}
                  />
                ) : (
                  <input
                    disabled
                    value={displayTitle}
                    className={`${inputCls} opacity-70 cursor-not-allowed`}
                  />
                )}
              </label>
            </div>

            <label className="block">
              <span className="block pb-1.5 text-neutral-600 font-medium">
                Bio / Work Responsibilities Note
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Working hours, key focus areas, or handover notes..."
                className={inputCls}
              />
            </label>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingInfo}
                className="px-6 py-2.5 rounded-xl bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.16em] font-medium transition-colors disabled:opacity-60"
              >
                {savingInfo ? "Saving..." : "Save Profile Info"}
              </button>
            </div>
          </form>

          {/* Security & Password Card */}
          <form onSubmit={handleChangePassword} className={`${cardCls} p-6 space-y-4 text-xs`}>
            <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-maroon" />
              Account Security &amp; Password
            </h2>

            {passError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-maroon">
                {passError}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">New Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="block pb-1.5 text-neutral-600 font-medium">
                  Confirm Password
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={inputCls}
                />
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingPass}
                className="px-6 py-2.5 rounded-xl border border-charcoal text-charcoal hover:bg-charcoal hover:text-ivory text-xs uppercase tracking-[0.16em] font-medium transition-colors disabled:opacity-60"
              >
                {savingPass ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
