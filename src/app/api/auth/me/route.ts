import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";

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
  const body = (await req.json()) as {
    newPassword?: string;
    fullName?: string;
    phone?: string;
  };
  const db = await getDb();

  if (body.newPassword) {
    if (body.newPassword.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }
    await db.execute(
      "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [hashPassword(body.newPassword), user.id]
    );
  }

  if (body.fullName || body.phone !== undefined) {
    await db.execute(
      "UPDATE users SET full_name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [
        (body.fullName || user.full_name).trim(),
        body.phone !== undefined ? body.phone.trim() || null : user.phone,
        user.id,
      ]
    );
  }

  return NextResponse.json({ ok: true });
}
