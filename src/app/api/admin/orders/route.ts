import { NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { hydrateOrder } from "@/lib/orders";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  try {
    await requireCapability("orders_read");
    await ensureSeeded();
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
      where.push("CAST(created_at AS DATE) >= CAST(? AS DATE)");
      params.push(dateFrom);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    const db = await getDb();
    const rows = await db.queryAll<Record<string, unknown>>(
      `SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT 200`,
      params
    );

    return NextResponse.json({
      orders: await Promise.all(rows.map((r) => hydrateOrder(r))),
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
