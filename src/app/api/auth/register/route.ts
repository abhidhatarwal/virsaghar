import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    ensureSeeded();
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
    };

    const fullName = (body.fullName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const phone = (body.phone || "").trim();
    const password = body.password || "";

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Full name, valid email, and password (8+ characters) are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = ?")
      .get(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
       VALUES (?, ?, ?, ?, ?, 'customer', 0, 1)`
    ).run(userId, email, phone || null, fullName, hashPassword(password));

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
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
