import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; consent?: boolean };
  const email = (body.email || "").trim().toLowerCase();

  if (!email.includes("@")) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!body.consent) {
    return NextResponse.json(
      { error: "Please confirm marketing consent before subscribing." },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare(
    `INSERT INTO newsletter_subscribers (id, email, consent_granted, status)
     VALUES (?, ?, 1, 'subscribed')
     ON CONFLICT(email) DO UPDATE SET consent_granted = 1, status = 'subscribed'`
  ).run(crypto.randomUUID(), email);

  return NextResponse.json({
    ok: true,
    message: "Welcome to VIRSA GHAR. You are subscribed to heritage stories and collection launches.",
  });
}
