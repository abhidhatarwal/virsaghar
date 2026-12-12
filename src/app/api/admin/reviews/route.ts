import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const reviews = db
      .prepare(
        `SELECT r.*, p.name as product_name, p.slug as product_slug
         FROM reviews r
         JOIN products p ON p.id = r.product_id
         ORDER BY r.created_at DESC`
      )
      .all();
    return NextResponse.json({ reviews });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      id?: string;
      status?: "pending" | "approved" | "rejected" | "hidden";
      admin_reply?: string;
    };
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const db = getDb();
    db.prepare(
      `UPDATE reviews
       SET status = COALESCE(?, status),
           admin_reply = COALESCE(?, admin_reply)
       WHERE id = ?`
    ).run(body.status || null, body.admin_reply ?? null, body.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
