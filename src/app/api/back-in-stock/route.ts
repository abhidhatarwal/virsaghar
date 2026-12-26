import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail, sanitizePhone, sanitizeText } from "@/lib/sanitize";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`bis:${ip}`, 12, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many alert requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as {
    productId?: string;
    variantId?: string;
    email?: string;
    phone?: string;
  };

  const productId = sanitizeText(body.productId, 80);
  const variantId = sanitizeText(body.variantId, 80);
  const email = sanitizeEmail(body.email);
  const phone = sanitizePhone(body.phone, 20);

  if (!productId || !variantId || !email) {
    return NextResponse.json(
      { error: "Product, size variant, and valid email are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await db.execute(
    `INSERT INTO back_in_stock_requests (id, product_id, variant_id, email, phone)
     VALUES (?, ?, ?, ?, ?)`,
    [crypto.randomUUID(), productId, variantId, email, phone || null]
  );

  return NextResponse.json({
    ok: true,
    message: "You will be notified once this size is back in stock.",
  });
}
