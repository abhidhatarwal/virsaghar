import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail, sanitizePhone, sanitizeText } from "@/lib/sanitize";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`register:${ip}`, 10, 60 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    await ensureSeeded();
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
    };

    const fullName = sanitizeText(body.fullName, 100);
    const email = sanitizeEmail(body.email);
    const phone = sanitizePhone(body.phone, 20);
    const password = typeof body.password === "string" ? body.password : "";

    if (!fullName || !email || password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          error:
            "Full name, valid email, and password (8–128 characters) are required.",
        },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db.queryOne(
      "SELECT id FROM users WHERE LOWER(email) = ?",
      [email]
    );
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    await db.execute(
      `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
       VALUES (?, ?, ?, ?, ?, 'customer', FALSE, TRUE)`,
      [userId, email, phone || null, fullName, hashPassword(password)]
    );

    await setSessionCookie(userId, "customer");

    return NextResponse.json(
      {
        user: {
          id: userId,
          email,
          phone: phone || null,
          full_name: fullName,
          role: "customer",
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
