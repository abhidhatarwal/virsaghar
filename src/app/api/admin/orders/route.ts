import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { hydrateOrder } from "@/lib/orders";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    ensureSeeded();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";
    const dateFrom = searchParams.get("dateFrom")?.trim() || "";

    const where: string[] = [];
    const params: string[] = [];

    if (q) {
      where.push(
        "(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ?)"
      );
      const term = `%${q.toLowerCase()}%`;
      params.push(term, term, term);
    }
    if (status) {
      where.push("order_status = ?");
      params.push(status);
    }
    if (dateFrom) {
      where.push("date(created_at) >= date(?)");
      params.push(dateFrom);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT 200`)
      .all(...params) as Record<string, unknown>[];

    return NextResponse.json({ orders: rows.map(hydrateOrder) });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
