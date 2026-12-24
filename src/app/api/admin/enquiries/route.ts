import { NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireCapability("enquiries");
    const db = await getDb();
    const enquiries = await db.queryAll(
      "SELECT * FROM contact_enquiries ORDER BY created_at DESC LIMIT 200"
    );
    const subscribers = await db.queryAll(
      "SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 200"
    );
    const backInStock = await db.queryAll(
      `SELECT b.*, p.name as product_name, pv.size, pv.colour_name
       FROM back_in_stock_requests b
       JOIN products p ON p.id = b.product_id
       JOIN product_variants pv ON pv.id = b.variant_id
       ORDER BY b.created_at DESC LIMIT 100`
    );

    return NextResponse.json({ enquiries, subscribers, backInStock });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireCapability("enquiries");
    const body = (await req.json()) as {
      id?: string;
      status?: "new" | "in_progress" | "resolved";
    };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status required" }, { status: 400 });
    }
    const db = await getDb();
    await db.execute("UPDATE contact_enquiries SET status = ? WHERE id = ?", [
      body.status,
      body.id,
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
