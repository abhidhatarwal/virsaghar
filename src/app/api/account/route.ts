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

  const db = await getDb();
  const orderRows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM orders
     WHERE user_id = ? OR LOWER(customer_email) = LOWER(?)
     ORDER BY created_at DESC`,
    [user.id, user.email]
  );

  const addresses = await db.queryAll(
    "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC",
    [user.id]
  );

  const reviews = await db.queryAll(
    `SELECT r.*, p.name as product_name
     FROM reviews r
     JOIN products p ON p.id = r.product_id
     WHERE r.user_id = ?
     ORDER BY r.created_at DESC`,
    [user.id]
  );

  return NextResponse.json({
    user,
    orders: await Promise.all(orderRows.map((r) => hydrateOrder(r))),
    addresses,
    reviews,
  });
}

export async function POST(req: Request) {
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

  const db = await getDb();
  if (body.isDefault) {
    await db.execute("UPDATE addresses SET is_default = FALSE WHERE user_id = ?", [
      user.id,
    ]);
  }

  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO addresses (
      id, user_id, label, full_name, phone, house_flat, street_locality,
      landmark, city, state, pin_code, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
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
      Boolean(body.isDefault),
    ]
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

  const db = await getDb();
  await db.execute("DELETE FROM addresses WHERE id = ? AND user_id = ?", [
    id,
    user.id,
  ]);
  return NextResponse.json({ ok: true });
}
