import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateAndComputeCoupon } from "@/lib/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail, sanitizeText } from "@/lib/sanitize";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`coupon:${ip}`, 30, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { valid: false, discountInr: 0, message: "Too many coupon attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const user = await getCurrentUser();
  const body = (await req.json()) as {
    code?: string;
    subtotalInr?: number;
    customerEmail?: string;
    productIds?: string[];
  };

  const result = await validateAndComputeCoupon({
    code: sanitizeText(body.code, 40),
    subtotalInr: Math.max(0, Number(body.subtotalInr || 0)),
    userId: user?.id || null,
    customerEmail: sanitizeEmail(body.customerEmail) || user?.email || null,
    productIds: Array.isArray(body.productIds)
      ? body.productIds.slice(0, 50).map((id) => sanitizeText(id, 80)).filter(Boolean)
      : [],
  });

  return NextResponse.json(result, { status: result.valid ? 200 : 400 });
}
