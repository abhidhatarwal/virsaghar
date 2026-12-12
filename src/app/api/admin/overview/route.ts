import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    await requireAdmin();
    ensureSeeded();
    const db = getDb();

    const summary = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN order_status != 'Cancelled' THEN total_inr ELSE 0 END), 0) as total_sales,
           COUNT(*) as total_orders,
           COUNT(CASE WHEN date(created_at) = date('now') THEN 1 END) as todays_orders,
           COALESCE(SUM(CASE WHEN strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now') AND order_status != 'Cancelled' THEN total_inr ELSE 0 END), 0) as monthly_revenue,
           COALESCE(AVG(CASE WHEN order_status != 'Cancelled' THEN total_inr END), 0) as avg_order_value,
           COUNT(CASE WHEN order_status IN ('Order Placed', 'Payment Confirmed', 'Processing', 'Packed') THEN 1 END) as pending_orders,
           COUNT(CASE WHEN order_status = 'Delivered' THEN 1 END) as delivered_orders,
           COUNT(CASE WHEN order_status = 'Cancelled' THEN 1 END) as cancelled_orders
         FROM orders`
      )
      .get() as Record<string, number>;

    const lowStock = db
      .prepare(
        `SELECT pv.id, pv.product_id, p.name as product_name, p.sku, pv.colour_name, pv.size, pv.stock_quantity, pv.low_stock_threshold
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         WHERE pv.stock_quantity <= pv.low_stock_threshold AND pv.is_active = 1
         ORDER BY pv.stock_quantity ASC
         LIMIT 20`
      )
      .all();

    const bestsellingProducts = db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.selling_price_inr,
                COALESCE(SUM(oi.quantity), 0) as units_sold,
                COALESCE(SUM(oi.line_total_inr), 0) as revenue_inr
         FROM products p
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.order_status != 'Cancelled'
         GROUP BY p.id
         ORDER BY units_sold DESC, p.is_bestseller DESC
         LIMIT 8`
      )
      .all();

    const dailySales = db
      .prepare(
        `SELECT date(created_at) as day,
                COUNT(*) as orders,
                COALESCE(SUM(CASE WHEN order_status != 'Cancelled' THEN total_inr ELSE 0 END), 0) as revenue
         FROM orders
         WHERE created_at >= datetime('now', '-14 days')
         GROUP BY date(created_at)
         ORDER BY day ASC`
      )
      .all();

    const revenueByCategory = db
      .prepare(
        `SELECT COALESCE(c.name, 'Uncategorized') as category_name,
                COALESCE(SUM(oi.line_total_inr), 0) as revenue_inr,
                COALESCE(SUM(oi.quantity), 0) as units
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         GROUP BY c.id
         ORDER BY revenue_inr DESC`
      )
      .all();

    const ordersByStatus = db
      .prepare(
        `SELECT order_status as status, COUNT(*) as count
         FROM orders
         GROUP BY order_status`
      )
      .all();

    return NextResponse.json({
      summary,
      lowStock,
      bestsellingProducts,
      dailySales,
      revenueByCategory,
      ordersByStatus,
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
