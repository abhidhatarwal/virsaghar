import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, requireAdmin, requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { ensurePortalSchema, listStaffProfiles, logStaffActivity } from "@/lib/portal";
import { DEPARTMENT_CONFIG } from "@/lib/departments";
import type { DepartmentKey, StaffCapability } from "@/lib/types";

export async function GET() {
  try {
    await requireStaff();
    await ensureSeeded();
    const staff = await listStaffProfiles();
    return NextResponse.json({ staff });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    await ensureSeeded();
    const body = (await req.json()) as {
      email?: string;
      full_name?: string;
      password?: string;
      department?: DepartmentKey;
      job_title?: string;
      reports_to_email?: string;
      notes?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const fullName = (body.full_name || "").trim();
    const password = body.password || "";
    const department = body.department;

    if (
      !email ||
      !fullName ||
      password.length < 8 ||
      !department ||
      !(department in DEPARTMENT_CONFIG) ||
      department === "executive"
    ) {
      return NextResponse.json(
        {
          error:
            "Valid email, full name, department, and password (8+ chars) are required. Co-founder accounts cannot be added dynamically.",
        },
        { status: 400 }
      );
    }

    const db = await ensurePortalSchema();
    const nowIso = new Date().toISOString();
    const defaultReportsTo = DEPARTMENT_CONFIG[department].reportsToEmail;
    const reportsTo = (body.reports_to_email || defaultReportsTo).trim().toLowerCase();
    const jobTitle = (body.job_title || DEPARTMENT_CONFIG[department].name).trim();

    const existing = await db.queryOne<{ id: string; role: string }>(
      "SELECT id, role FROM users WHERE LOWER(email) = ?",
      [email]
    );
    if (existing?.role === "admin") {
      return NextResponse.json(
        { error: "Cannot overwrite an executive admin account." },
        { status: 400 }
      );
    }

    let userId = existing?.id || `usr-staff-${crypto.randomBytes(6).toString("hex")}`;
    if (!existing) {
      await db.execute(
        `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
         VALUES (?, ?, NULL, ?, ?, 'customer', TRUE, TRUE)`,
        [userId, email, fullName, hashPassword(password)]
      );
    } else {
      await db.execute(
        `UPDATE users SET full_name = ?, password_hash = ?, is_active = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [fullName, hashPassword(password), userId]
      );
    }

    await db.execute(
      `INSERT INTO staff_profiles (user_id, department, job_title, reports_to_email, custom_permissions_json, notes, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, '[]', ?, 1, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET
         department = excluded.department,
         job_title = excluded.job_title,
         reports_to_email = excluded.reports_to_email,
         notes = excluded.notes,
         is_active = 1,
         updated_at = excluded.updated_at`,
      [userId, department, jobTitle, reportsTo, (body.notes || "").trim(), nowIso, nowIso]
    );

    await logStaffActivity({
      actorEmail: admin.email,
      actorName: admin.full_name,
      department: "executive",
      action: "Provisioned Staff Profile",
      target: email,
      details: `${department} (${jobTitle})`,
    });

    return NextResponse.json({ ok: true, user_id: userId }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    await ensureSeeded();
    const body = (await req.json()) as {
      user_id?: string;
      department?: DepartmentKey;
      job_title?: string;
      reports_to_email?: string;
      custom_permissions?: StaffCapability[];
      is_active?: boolean;
      new_password?: string;
      notes?: string;
    };

    if (!body.user_id) {
      return NextResponse.json({ error: "user_id is required" }, { status: 400 });
    }

    const db = await ensurePortalSchema();
    const targetUser = await db.queryOne<{ id: string; email: string; role: string }>(
      "SELECT id, email, role FROM users WHERE id = ?",
      [body.user_id]
    );
    if (!targetUser) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }

    if (body.new_password) {
      if (body.new_password.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters." },
          { status: 400 }
        );
      }
      await db.execute(
        "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [hashPassword(body.new_password), body.user_id]
      );
    }

    if (body.is_active !== undefined && targetUser.role !== "admin") {
      await db.execute("UPDATE staff_profiles SET is_active = ?, updated_at = ? WHERE user_id = ?", [
        body.is_active ? 1 : 0,
        new Date().toISOString(),
        body.user_id,
      ]);
      await db.execute("UPDATE users SET is_active = ? WHERE id = ?", [
        Boolean(body.is_active),
        body.user_id,
      ]);
    }

    const nextDept =
      body.department &&
      body.department in DEPARTMENT_CONFIG &&
      targetUser.role !== "admin"
        ? body.department
        : undefined;

    if (
      nextDept ||
      body.job_title !== undefined ||
      body.reports_to_email !== undefined ||
      body.custom_permissions !== undefined ||
      body.notes !== undefined
    ) {
      await db.execute(
        `UPDATE staff_profiles SET
           department = COALESCE(?, department),
           job_title = COALESCE(?, job_title),
           reports_to_email = COALESCE(?, reports_to_email),
           custom_permissions_json = COALESCE(?, custom_permissions_json),
           notes = COALESCE(?, notes),
           updated_at = ?
         WHERE user_id = ?`,
        [
          nextDept || null,
          body.job_title !== undefined ? body.job_title.trim() : null,
          body.reports_to_email !== undefined ? body.reports_to_email.trim().toLowerCase() : null,
          body.custom_permissions !== undefined
            ? JSON.stringify(body.custom_permissions)
            : null,
          body.notes !== undefined ? body.notes.trim() : null,
          new Date().toISOString(),
          body.user_id,
        ]
      );
    }

    await logStaffActivity({
      actorEmail: admin.email,
      actorName: admin.full_name,
      department: "executive",
      action: "Updated Staff Access",
      target: targetUser.email,
      details: body.new_password ? "Access / Password updated" : "Access / Profile updated",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
