import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getCurrentUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizePhone, sanitizeText } from "@/lib/sanitize";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`auth-me-patch:${user.id}:${ip}`, 12, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many profile update attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as {
    currentPassword?: string;
    newPassword?: string;
    fullName?: string;
    phone?: string;
  };
  const db = await getDb();

  if (body.newPassword) {
    if (body.newPassword.length < 8 || body.newPassword.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }
    const existing = await db.queryOne<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = ?",
      [user.id]
    );
    if (
      !existing ||
      !body.currentPassword ||
      !verifyPassword(body.currentPassword, existing.password_hash)
    ) {
      return NextResponse.json(
        { error: "Please enter your valid current password to set a new password." },
        { status: 400 }
      );
    }
    await db.execute(
      "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [hashPassword(body.newPassword), user.id]
    );
  }

  if (body.fullName !== undefined || body.phone !== undefined) {
    const cleanName = sanitizeText(body.fullName ?? user.full_name, 100) || user.full_name;
    const cleanPhone =
      body.phone !== undefined ? sanitizePhone(body.phone, 20) || null : user.phone;
    await db.execute(
      "UPDATE users SET full_name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [cleanName, cleanPhone, user.id]
    );
  }

  return NextResponse.json({ ok: true });
}
