import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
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

    await setSessionCookie(String(user.id), user.role as UserRole);

    return NextResponse.json({
      user: {
        id: String(user.id),
        email: String(user.email),
        phone: user.phone ? String(user.phone) : null,
        full_name: String(user.full_name),
        role: user.role as UserRole,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
