import { NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { ensurePortalSchema } from "@/lib/portal";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireCapability("customers");
    const db = await getDb();
    await ensurePortalSchema(db);
    const customersRaw = await db.queryAll<Record<string, unknown>>(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
              COUNT(o.id) as total_orders,
              COALESCE(SUM(CASE WHEN o.order_status != 'Cancelled' THEN o.total_inr ELSE 0 END), 0) as total_spent_inr,
              MAX(o.created_at) as recent_order_at
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)
       WHERE u.role = 'customer'
         AND u.id NOT IN (SELECT user_id FROM staff_profiles)
       GROUP BY u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at
       ORDER BY total_spent_inr DESC, u.created_at DESC`
    );

    const customers = customersRaw.map((c) => ({
      id: String(c.id),
      full_name: String(c.full_name),
      email: String(c.email),
      phone: c.phone ? String(c.phone) : null,
      is_active: Boolean(c.is_active),
      created_at: String(c.created_at),
      total_orders: Number(c.total_orders || 0),
      total_spent_inr: Number(c.total_spent_inr || 0),
      recent_order_at: c.recent_order_at ? String(c.recent_order_at) : null,
    }));

    return NextResponse.json({ customers });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
