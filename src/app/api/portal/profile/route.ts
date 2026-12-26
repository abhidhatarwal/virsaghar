import { NextResponse } from "next/server";
import { hashPassword, requireStaff, verifyPassword } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { ensurePortalSchema, listStaffProfiles, logStaffActivity } from "@/lib/portal";
import { sanitizePhone, sanitizeText } from "@/lib/sanitize";

export async function GET() {
  try {
    const user = await requireStaff();
    const db = await ensurePortalSchema();
    const sp = await db.queryOne<Record<string, unknown>>(
      "SELECT department, job_title, reports_to_email, notes, last_seen_at, created_at FROM staff_profiles WHERE user_id = ?",
      [user.id]
    );

    const allStaff = await listStaffProfiles();
    const emailLower = user.email.toLowerCase();
    const reportsToEmail = String(sp?.reports_to_email || user.reports_to_email || "").toLowerCase();
    const manager = reportsToEmail
      ? allStaff.find((s) => s.email.toLowerCase() === reportsToEmail) || null
      : null;

    const directReports = allStaff
      .filter((s) => {
        if (s.user_id === user.id) return false;
        if (emailLower === "abhi@virsaghar.shop") {
          return (
            s.reports_to_email.toLowerCase() === "abhi@virsaghar.shop" ||
            s.department === "brand_marketing" ||
            s.department === "tech_support"
          );
        }
        if (emailLower === "bharat@virsaghar.shop") {
          return (
            s.reports_to_email.toLowerCase() === "bharat@virsaghar.shop" ||
            s.department === "inventory_dispatch" ||
            s.department === "finance_accounts"
          );
        }
        return s.reports_to_email.toLowerCase() === emailLower;
      })
      .map((s) => ({
        user_id: s.user_id,
        full_name: s.full_name,
        email: s.email,
        job_title: s.job_title,
        department: s.department,
        is_active: s.is_active,
      }));

    return NextResponse.json({
      profile: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        department: user.department || "executive",
        job_title: String(sp?.job_title || user.job_title || ""),
        reports_to_email: reportsToEmail,
        notes: String(sp?.notes || ""),
        last_seen_at: String(sp?.last_seen_at || ""),
        created_at: user.created_at,
        capabilities: user.capabilities || [],
        manager: manager
          ? {
              full_name: manager.full_name,
              email: manager.email,
              job_title: manager.job_title,
            }
          : null,
        direct_reports: directReports,
      },
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireStaff();
    const body = (await req.json()) as {
      full_name?: string;
      phone?: string;
      notes?: string;
      job_title?: string;
      current_password?: string;
      new_password?: string;
    };

    const db = await ensurePortalSchema();
    const nowIso = new Date().toISOString();

    if (body.new_password) {
      if (body.new_password.length < 8 || body.new_password.length > 128) {
        return NextResponse.json(
          { error: "New password must be between 8 and 128 characters." },
          { status: 400 }
        );
      }
      const existing = await db.queryOne<{ password_hash: string }>(
        "SELECT password_hash FROM users WHERE id = ?",
        [user.id]
      );
      if (
        !existing ||
        !body.current_password ||
        !verifyPassword(body.current_password, existing.password_hash)
      ) {
        return NextResponse.json(
          { error: "Please enter your current password before setting a new password." },
          { status: 400 }
        );
      }
      await db.execute(
        "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [hashPassword(body.new_password), user.id]
      );
    }

    if (body.full_name !== undefined || body.phone !== undefined) {
      const nextName = sanitizeText(body.full_name ?? user.full_name, 100) || user.full_name;
      const nextPhone =
        body.phone !== undefined ? sanitizePhone(body.phone, 20) || null : user.phone;
      await db.execute(
        "UPDATE users SET full_name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [nextName, nextPhone, user.id]
      );
    }

    if (body.notes !== undefined) {
      await db.execute(
        "UPDATE staff_profiles SET notes = ?, updated_at = ? WHERE user_id = ?",
        [body.notes.trim().slice(0, 500), nowIso, user.id]
      );
    }

    if (body.job_title !== undefined && user.role === "admin") {
      await db.execute(
        "UPDATE staff_profiles SET job_title = ?, updated_at = ? WHERE user_id = ?",
        [body.job_title.trim().slice(0, 80), nowIso, user.id]
      );
    }

    await logStaffActivity({
      actorEmail: user.email,
      actorName: body.full_name?.trim() || user.full_name,
      department: user.department || "executive",
      action: "Updated Own Profile",
      target: user.email,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
