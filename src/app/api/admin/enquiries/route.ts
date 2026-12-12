import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const enquiries = db
      .prepare("SELECT * FROM contact_enquiries ORDER BY created_at DESC LIMIT 200")
      .all();
    const subscribers = db
      .prepare("SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 200")
      .all();
    const backInStock = db
      .prepare(
        `SELECT b.*, p.name as product_name, pv.size, pv.colour_name
         FROM back_in_stock_requests b
         JOIN products p ON p.id = b.product_id
         JOIN product_variants pv ON pv.id = b.variant_id
         ORDER BY b.created_at DESC LIMIT 100`
      )
      .all();

    return NextResponse.json({ enquiries, subscribers, backInStock });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      id?: string;
      status?: "new" | "in_progress" | "resolved";
    };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status required" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("UPDATE contact_enquiries SET status = ? WHERE id = ?").run(
      body.status,
      body.id
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
