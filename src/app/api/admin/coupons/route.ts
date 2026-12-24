import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    await requireCapability("coupons");
    await ensureSeeded();
    const db = await getDb();
    const coupons = await db.queryAll("SELECT * FROM coupons ORDER BY created_at DESC");
    return NextResponse.json({ coupons });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireCapability("coupons");
    if (actor.role !== "admin" && actor.department !== "brand_marketing") {
      return NextResponse.json({ error: "Brand & Marketing or Admin access required" }, { status: 403 });
    }
    const body = (await req.json()) as {
      code?: string;
      description?: string;
      discount_type?: "percentage" | "fixed";
      discount_value?: number;
      min_order_inr?: number;
      max_discount_inr?: number | null;
      first_order_only?: boolean;
      usage_limit?: number | null;
      product_id?: string | null;
      collection_id?: string | null;
      expires_at?: string | null;
    };

    const code = (body.code || "").trim().toUpperCase();
    if (!code || !body.discount_value || Number(body.discount_value) <= 0) {
      return NextResponse.json(
        { error: "Valid coupon code and discount value are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const id = crypto.randomUUID();
    await db.execute(
      `INSERT INTO coupons (
        id, code, description, discount_type, discount_value, min_order_inr,
        max_discount_inr, first_order_only, usage_limit, product_id, collection_id,
        expires_at, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        id,
        code,
        body.description?.trim() || "",
        body.discount_type === "fixed" ? "fixed" : "percentage",
        Number(body.discount_value),
        Number(body.min_order_inr || 0),
        body.max_discount_inr ? Number(body.max_discount_inr) : null,
        Boolean(body.first_order_only),
        body.usage_limit ? Number(body.usage_limit) : null,
        body.product_id || null,
        body.collection_id || null,
        body.expires_at || null,
      ]
    );

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireCapability("coupons");
    if (actor.role !== "admin" && actor.department !== "brand_marketing") {
      return NextResponse.json({ error: "Brand & Marketing or Admin access required" }, { status: 403 });
    }
    const body = (await req.json()) as { id?: string; is_active?: boolean };
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const db = await getDb();
    await db.execute("UPDATE coupons SET is_active = ? WHERE id = ?", [
      Boolean(body.is_active),
      body.id,
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const actor = await requireCapability("coupons");
    if (actor.role !== "admin" && actor.department !== "brand_marketing") {
      return NextResponse.json({ error: "Brand & Marketing or Admin access required" }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const db = await getDb();
    await db.execute("DELETE FROM coupons WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
