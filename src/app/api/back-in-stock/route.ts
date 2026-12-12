import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    productId?: string;
    variantId?: string;
    email?: string;
    phone?: string;
  };

  const email = (body.email || "").trim().toLowerCase();
  if (!body.productId || !body.variantId || !email.includes("@")) {
    return NextResponse.json(
      { error: "Product, size variant, and valid email are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await db.execute(
    `INSERT INTO back_in_stock_requests (id, product_id, variant_id, email, phone)
     VALUES (?, ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      body.productId,
      body.variantId,
      email,
      body.phone?.trim() || null,
    ]
  );

  return NextResponse.json({
    ok: true,
    message: "You will be notified once this size is back in stock.",
  });
}
