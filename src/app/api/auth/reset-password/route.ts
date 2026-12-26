import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail } from "@/lib/sanitize";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`reset-pw:${ip}`, 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as { email?: string };
  const email = sanitizeEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
  }

  const db = await getDb();
  await db.queryOne<{ id: string }>(
    "SELECT id FROM users WHERE LOWER(email) = ?",
    [email]
  );

  // Uniform response regardless of whether account exists to prevent enumeration
  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, password reset instructions have been recorded. Contact care@virsaghar.shop if you need urgent help.",
  });
}
