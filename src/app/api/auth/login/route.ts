import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { resolveCapabilities } from "@/lib/departments";
import { ensurePortalSchema } from "@/lib/portal";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail } from "@/lib/sanitize";
import type { DepartmentKey, StaffCapability, UserRole } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login-ip:${ip}`, 30, 15 * 60_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a few minutes before retrying." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    await ensureSeeded();
    const body = (await req.json()) as { email?: string; password?: string };
    const email = sanitizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password || password.length > 128) {
      return NextResponse.json(
        { error: "Valid email and password are required." },
        { status: 400 }
      );
    }

    const acctLimit = checkRateLimit(`login-acct:${ip}:${email}`, 12, 15 * 60_000);
    if (!acctLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts for this account. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(acctLimit.retryAfterSec) } }
      );
    }

    const db = await getDb();
    const user = await db.queryOne<Record<string, unknown>>(
      "SELECT * FROM users WHERE LOWER(email) = ? AND is_active = TRUE",
      [email]
    );

    if (!user || !verifyPassword(password, String(user.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const role = user.role as UserRole;
    let department: DepartmentKey | null = role === "admin" ? "executive" : null;
    let jobTitle = role === "admin" ? "Co-Founder" : "";
    let reportsToEmail = "";
    let customPerms: StaffCapability[] = [];

    try {
      await ensurePortalSchema(db);
      const sp = await db.queryOne<Record<string, unknown>>(
        "SELECT department, job_title, reports_to_email, custom_permissions_json, is_active FROM staff_profiles WHERE user_id = ?",
        [String(user.id)]
      );
      if (sp) {
        if (!Boolean(Number(sp.is_active ?? 1)) && role !== "admin") {
          return NextResponse.json(
            { error: "This staff profile is currently paused." },
            { status: 403 }
          );
        }
        department = String(sp.department) as DepartmentKey;
        jobTitle = String(sp.job_title || "");
        reportsToEmail = String(sp.reports_to_email || "");
        try {
          const parsed = JSON.parse(String(sp.custom_permissions_json || "[]"));
          if (Array.isArray(parsed)) customPerms = parsed as StaffCapability[];
        } catch {
          customPerms = [];
        }
      }
    } catch {
      // ignore if portal schema error
    }

    await setSessionCookie(String(user.id), role);

    return NextResponse.json({
      user: {
        id: String(user.id),
        email: String(user.email),
        phone: user.phone ? String(user.phone) : null,
        full_name: String(user.full_name),
        role,
        department,
        job_title: jobTitle || undefined,
        reports_to_email: reportsToEmail || undefined,
        capabilities: resolveCapabilities(role, department, customPerms),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
