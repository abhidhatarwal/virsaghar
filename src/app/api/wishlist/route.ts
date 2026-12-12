import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ productIds: [] });
  }
  const db = getDb();
  const rows = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id) as { product_id: string }[];
  return NextResponse.json({ productIds: rows.map((r) => r.product_id) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const body = (await req.json()) as { productId?: string; mergeIds?: string[] };
  const db = getDb();

  if (Array.isArray(body.mergeIds)) {
    for (const pid of body.mergeIds) {
      db.prepare(
        "INSERT OR IGNORE INTO wishlists (id, user_id, product_id) VALUES (?, ?, ?)"
      ).run(crypto.randomUUID(), user.id, pid);
    }
  } else if (body.productId) {
    db.prepare(
      "INSERT OR IGNORE INTO wishlists (id, user_id, product_id) VALUES (?, ?, ?)"
    ).run(crypto.randomUUID(), user.id, body.productId);
  }

  const rows = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id) as { product_id: string }[];
  return NextResponse.json({ productIds: rows.map((r) => r.product_id) });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }
  const db = getDb();
  db.prepare("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?").run(
    user.id,
    productId
  );
  return NextResponse.json({ ok: true });
}
