"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DEPARTMENT_CONFIG } from "@/lib/departments";
import type { StaffProfile } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";
import { AdminTeamDirectoryView } from "./AdminTeamHub";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";

function TreeNode({
  title,
  name,
  accent = "default",
}: {
  title: string;
  name?: string;
  accent?: "root" | "exec" | "vp" | "default";
}) {
  const styles =
    accent === "root"
      ? "bg-charcoal text-ivory border-charcoal"
      : accent === "exec"
      ? "bg-maroon text-ivory border-maroon shadow-sm"
      : accent === "vp"
      ? "bg-white text-charcoal border-charcoal/25 shadow-xs"
      : "bg-[#FAF8F4] text-charcoal border-neutral-200";

  return (
    <div
      className={`px-4 py-2.5 rounded-xl border text-center min-w-[165px] max-w-[220px] ${styles}`}
    >
      <p
        className={`text-[10px] uppercase tracking-[0.16em] font-semibold ${
          accent === "root" || accent === "exec" ? "text-gold-light" : "text-maroon"
        }`}
      >
        {title}
      </p>
      {name && <p className="text-xs sm:text-sm font-semibold mt-0.5 truncate">{name}</p>}
    </div>
  );
}

export function AdminOrgChartView({
  user,
  onStatusBanner,
}: {
  user: AuthUser;
  onStatusBanner: (msg: string) => void;
}) {
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const canViewDirectory =
    user.role === "admin" || user.department === "tech_support";

  const loadStaff = useCallback(async () => {
    const res = await fetch("/api/portal/staff", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { staff: StaffProfile[] };
      setStaff(d.staff || []);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const abhi = staff.find((s) => s.email.toLowerCase() === "abhi@virsaghar.shop");
  const bharat = staff.find((s) => s.email.toLowerCase() === "bharat@virsaghar.shop");

  const abhiDepts = [DEPARTMENT_CONFIG.brand_marketing, DEPARTMENT_CONFIG.tech_support];
  const bharatDepts = [
    DEPARTMENT_CONFIG.inventory_dispatch,
    DEPARTMENT_CONFIG.finance_accounts,
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          Company Structure
        </p>
        <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
          Organisation Chart
        </h1>
      </div>

      <div className={`${cardCls} p-6 sm:p-10 overflow-x-auto`}>
        <div className="min-w-[740px] flex flex-col items-center">
          {/* Level 1: Brand Root */}
          <TreeNode title="VIRSA GHAR" name="Executive Board" accent="root" />
          <div className="w-px h-7 bg-neutral-300" />

          {/* Branch Split to CEO & COO */}
          <div className="w-1/2 h-px bg-neutral-300" />
          <div className="w-full grid grid-cols-2 gap-8">
            {/* LEFT BRANCH: ABHI (CEO) */}
            <div className="flex flex-col items-center">
              <div className="w-px h-6 bg-neutral-300" />
              <TreeNode
                title="Chief Executive Officer (CEO)"
                name={abhi?.full_name || "Abhi"}
                accent="exec"
              />
              <div className="w-px h-7 bg-neutral-300" />

              {/* Split to 2 VPs under CEO */}
              <div className="w-1/2 h-px bg-neutral-300" />
              <div className="w-full grid grid-cols-2 gap-4">
                {abhiDepts.map((dept) => {
                  const deptMembers = staff.filter((s) => s.department === dept.key);
                  const vp = deptMembers[0];
                  const subMembers = deptMembers.slice(1);
                  return (
                    <div key={dept.key} className="flex flex-col items-center">
                      <div className="w-px h-6 bg-neutral-300" />
                      <TreeNode
                        title={dept.vpTitle}
                        name={vp?.full_name || dept.shortName}
                        accent="vp"
                      />
                      {subMembers.map((sub) => (
                        <React.Fragment key={sub.user_id}>
                          <div className="w-px h-4 bg-neutral-300" />
                          <TreeNode title={sub.job_title} name={sub.full_name} />
                        </React.Fragment>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT BRANCH: BHARAT (COO) */}
            <div className="flex flex-col items-center">
              <div className="w-px h-6 bg-neutral-300" />
              <TreeNode
                title="Chief Operating Officer (COO)"
                name={bharat?.full_name || "Bharat Jindal"}
                accent="exec"
              />
              <div className="w-px h-7 bg-neutral-300" />

              {/* Split to 2 VPs under COO */}
              <div className="w-1/2 h-px bg-neutral-300" />
              <div className="w-full grid grid-cols-2 gap-4">
                {bharatDepts.map((dept) => {
                  const deptMembers = staff.filter((s) => s.department === dept.key);
                  const vp = deptMembers[0];
                  const subMembers = deptMembers.slice(1);
                  return (
                    <div key={dept.key} className="flex flex-col items-center">
                      <div className="w-px h-6 bg-neutral-300" />
                      <TreeNode
                        title={dept.vpTitle}
                        name={vp?.full_name || dept.shortName}
                        accent="vp"
                      />
                      {subMembers.map((sub) => (
                        <React.Fragment key={sub.user_id}>
                          <div className="w-px h-4 bg-neutral-300" />
                          <TreeNode title={sub.job_title} name={sub.full_name} />
                        </React.Fragment>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {canViewDirectory && (
        <AdminTeamDirectoryView
          user={user}
          onStatusBanner={(msg) => {
            onStatusBanner(msg);
            void loadStaff();
          }}
          embedded
        />
      )}
    </div>
  );
}
