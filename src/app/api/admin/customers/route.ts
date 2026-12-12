import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();
    const customers = await db.queryAll(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
              COUNT(o.id) as total_orders,
              COALESCE(SUM(CASE WHEN o.order_status != 'Cancelled' THEN o.total_inr ELSE 0 END), 0) as total_spent_inr,
              MAX(o.created_at) as recent_order_at
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)
       WHERE u.role = 'customer'
       GROUP BY u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at
       ORDER BY total_spent_inr DESC, u.created_at DESC`
    );

    return NextResponse.json({ customers });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
