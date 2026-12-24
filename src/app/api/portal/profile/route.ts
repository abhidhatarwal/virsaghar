import { NextResponse } from "next/server";
import { hashPassword, requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { ensurePortalSchema, logStaffActivity } from "@/lib/portal";

export async function GET() {
  try {
    const user = await requireStaff();
    const db = await ensurePortalSchema();
    const sp = await db.queryOne<Record<string, unknown>>(
      "SELECT department, job_title, reports_to_email, notes, last_seen_at, created_at FROM staff_profiles WHERE user_id = ?",
      [user.id]
    );

    return NextResponse.json({
      profile: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        department: user.department || "executive",
        job_title: String(sp?.job_title || user.job_title || ""),
        reports_to_email: String(sp?.reports_to_email || user.reports_to_email || ""),
        notes: String(sp?.notes || ""),
        last_seen_at: String(sp?.last_seen_at || ""),
        created_at: user.created_at,
        capabilities: user.capabilities || [],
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
      new_password?: string;
    };

    const db = await ensurePortalSchema();
    const nowIso = new Date().toISOString();

    if (body.new_password) {
      if (body.new_password.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters." },
          { status: 400 }
        );
      }
      await db.execute(
        "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [hashPassword(body.new_password), user.id]
      );
    }

    if (body.full_name !== undefined || body.phone !== undefined) {
      const nextName = (body.full_name || user.full_name).trim();
      const nextPhone =
        body.phone !== undefined ? body.phone.trim() || null : user.phone;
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
