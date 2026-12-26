import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeMultilineText, sanitizeSafeUrl, sanitizeText } from "@/lib/sanitize";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`reviews:${ip}`, 10, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many review submissions. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in to submit a verified customer review." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      productId?: string;
      rating?: number;
      reviewText?: string;
      photoUrl?: string;
    };

    const productId = sanitizeText(body.productId, 80);
    const rating = Number(body.rating);
    const reviewText = sanitizeMultilineText(body.reviewText, 2000);
    const safePhotoUrl = sanitizeSafeUrl(body.photoUrl, "");

    if (
      !productId ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      reviewText.length < 10
    ) {
      return NextResponse.json(
        {
          error:
            "Valid product, rating (1-5), and review text (10+ characters) are required.",
        },
        { status: 400 }
      );
    }

    const db = await getDb();
    const purchased = await db.queryOne<{ order_id: string }>(
      `SELECT o.id as order_id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE (o.user_id = ? OR LOWER(o.customer_email) = LOWER(?))
       AND oi.product_id = ?
       AND o.order_status != 'Cancelled'
       LIMIT 1`,
      [user.id, user.email, productId]
    );

    if (!purchased) {
      return NextResponse.json(
        { error: "Only verified purchasers of this jutti can submit a review." },
        { status: 403 }
      );
    }

    const reviewId = crypto.randomUUID();
    await db.execute(
      `INSERT INTO reviews (
        id, product_id, user_id, order_id, customer_name, rating, review_text, photo_url,
        is_verified_purchase, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, 'pending')`,
      [
        reviewId,
        productId,
        user.id,
        purchased.order_id,
        user.full_name,
        rating,
        reviewText,
        safePhotoUrl || null,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        message: "Thank you! Your verified review has been submitted for moderation.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit review right now." },
      { status: 500 }
    );
  }
}
