import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hydrateOrder } from "@/lib/orders";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const orderRows = db
    .prepare(
      `SELECT * FROM orders
       WHERE user_id = ? OR LOWER(customer_email) = LOWER(?)
       ORDER BY created_at DESC`
    )
    .all(user.id, user.email) as Record<string, unknown>[];

  const addresses = db
    .prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC")
    .all(user.id);

  const reviews = db
    .prepare(
      `SELECT r.*, p.name as product_name
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({
    user,
    orders: orderRows.map(hydrateOrder),
    addresses,
    reviews,
  });
}

export async function POST(req: Request) {
  // Save a new customer address
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    label?: string;
    fullName?: string;
    phone?: string;
    houseFlat?: string;
    streetLocality?: string;
    landmark?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    isDefault?: boolean;
  };

  if (
    !body.fullName?.trim() ||
    !body.phone?.trim() ||
    !body.houseFlat?.trim() ||
    !body.streetLocality?.trim() ||
    !body.city?.trim() ||
    !body.state?.trim() ||
    !/^\d{6}$/.test((body.pinCode || "").trim())
  ) {
    return NextResponse.json(
      { error: "Complete address fields and a 6-digit PIN code are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  if (body.isDefault) {
    db.prepare("UPDATE addresses SET is_default = 0 WHERE user_id = ?").run(user.id);
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO addresses (
      id, user_id, label, full_name, phone, house_flat, street_locality,
      landmark, city, state, pin_code, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    body.label?.trim() || "Home",
    body.fullName.trim(),
    body.phone.trim(),
    body.houseFlat.trim(),
    body.streetLocality.trim(),
    body.landmark?.trim() || null,
    body.city.trim(),
    body.state.trim(),
    body.pinCode!.trim(),
    body.isDefault ? 1 : 0
  );

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("addressId");
  if (!id) return NextResponse.json({ error: "addressId required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").run(id, user.id);
  return NextResponse.json({ ok: true });
}
