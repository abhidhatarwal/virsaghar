"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldCheck, User as UserIcon } from "lucide-react";
import { DEPARTMENT_CONFIG } from "@/lib/departments";
import type { DepartmentKey, StaffCapability } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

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
  const [notes, setNotes] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    const res = await fetch("/api/portal/profile", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { profile: ProfileDetails };
      setProfile(d.profile);
      setFullName(d.profile.full_name || "");
      setPhone(d.profile.phone || "");
      setNotes(d.profile.notes || "");
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          notes,
          ...(newPassword.trim() ? { new_password: newPassword.trim() } : {}),
        }),
      });
      const d = (await res.json()) as { error?: string };
      if (res.ok) {
        onProfileUpdated({ full_name: fullName.trim() });
        setNewPassword("");
        onStatusBanner("Your profile has been updated.");
        void loadProfile();
      } else {
        onStatusBanner(d.error || "Unable to update profile.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className={`${cardCls} p-10 text-center text-xs text-neutral-500`}>
        Loading your profile...
      </div>
    );
  }

  const deptMeta = DEPARTMENT_CONFIG[profile.department] || DEPARTMENT_CONFIG.executive;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          Personal Account &amp; Credentials
        </p>
        <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
          My Profile
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Summary Card */}
        <div className={`${cardCls} lg:col-span-5 p-6 space-y-5`}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-maroon text-ivory flex items-center justify-center text-xl font-semibold">
              {profile.full_name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h2 className="editorial-heading text-2xl font-semibold text-charcoal">
                {profile.full_name}
              </h2>
              <p className="text-xs font-medium text-maroon">
                {profile.job_title || deptMeta.shortName}
              </p>
            </div>
          </div>

          <div className="divide-y divide-neutral-100 text-xs">
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-neutral-500">Work Email</span>
              <span className="font-medium text-charcoal">{profile.email}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-neutral-500">Phone</span>
              <span className="font-medium text-charcoal">{profile.phone || "Not added"}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-neutral-500">Department</span>
              <span className="font-medium text-charcoal">{deptMeta.name}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-neutral-500">Reports To</span>
              <span className="font-medium text-charcoal">
                {profile.reports_to_email || "Executive Board"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-neutral-500">Last Active</span>
              <span className="font-medium text-charcoal tabular-nums">
                {profile.last_seen_at ? profile.last_seen_at.slice(0, 16).replace("T", " ") : "Now"}
              </span>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-neutral-400 flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              Granted Permissions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.capabilities.map((cap) => (
                <span
                  key={cap}
                  className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[10px] text-neutral-600"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Edit Details + Password Form */}
        <form onSubmit={handleSave} className={`${cardCls} lg:col-span-7 p-6 space-y-4 text-xs`}>
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-maroon" />
            Update Personal Information
          </h2>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="block pb-1 text-neutral-600">Full Name</span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="block pb-1 text-neutral-600">Phone Number</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className={inputCls}
              />
            </label>
          </div>

          <label className="block">
            <span className="block pb-1 text-neutral-600">Bio / Work Notes</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Shift hours, specialty, or contact preference..."
              className={inputCls}
            />
          </label>

          <div className="pt-3 border-t border-neutral-100 space-y-2">
            <p className="font-semibold text-charcoal flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-neutral-500" />
              Change Password (Optional)
            </p>
            <input
              type="password"
              minLength={8}
              placeholder="Enter new password (min 8 chars) or leave blank"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.16em] font-medium transition-colors disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
