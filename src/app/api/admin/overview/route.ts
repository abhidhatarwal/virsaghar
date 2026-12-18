import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = await getDb();

    const allOrders = await db.queryAll<{
      order_status: string;
      total_inr: number;
      created_at: string;
    }>("SELECT order_status, total_inr, created_at FROM orders");

    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const monthPrefix = now.toISOString().slice(0, 7);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400_000)
      .toISOString()
      .slice(0, 10);

    let total_sales = 0;
    let todays_orders = 0;
    let monthly_revenue = 0;
    let nonCancelledCount = 0;
    let pending_orders = 0;
    let delivered_orders = 0;
    let cancelled_orders = 0;

    const dailyMap = new Map<string, { orders: number; revenue: number }>();
    const statusMap = new Map<string, number>();

    for (const o of allOrders) {
      const day = String(o.created_at).slice(0, 10);
      const total = Number(o.total_inr || 0);
      const st = String(o.order_status);

      statusMap.set(st, (statusMap.get(st) || 0) + 1);

      if (day === todayIso) todays_orders++;
      if (st !== "Cancelled") {
        total_sales += total;
        nonCancelledCount++;
        if (day.startsWith(monthPrefix)) monthly_revenue += total;
      }
      if (["Order Placed", "Payment Confirmed", "Processing", "Packed"].includes(st)) {
        pending_orders++;
      } else if (st === "Delivered") {
        delivered_orders++;
      } else if (st === "Cancelled") {
        cancelled_orders++;
      }

      if (day >= fourteenDaysAgo) {
        const entry = dailyMap.get(day) || { orders: 0, revenue: 0 };
        entry.orders += 1;
        if (st !== "Cancelled") entry.revenue += total;
        dailyMap.set(day, entry);
      }
    }

    const dailySales = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, val]) => ({ day, orders: val.orders, revenue: val.revenue }));

    const ordersByStatus = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    const lowStock = await db.queryAll(
      `SELECT pv.id, pv.product_id, p.name as product_name, p.sku, pv.colour_name, pv.size, pv.stock_quantity, pv.low_stock_threshold
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.stock_quantity <= pv.low_stock_threshold AND pv.is_active = TRUE
       ORDER BY pv.stock_quantity ASC
       LIMIT 20`
    );

    const bestsellingProductsRaw = await db.queryAll<Record<string, unknown>>(
      `SELECT p.id, p.name, p.slug, p.selling_price_inr,
              COALESCE(SUM(oi.quantity), 0) as units_sold,
              COALESCE(SUM(oi.line_total_inr), 0) as revenue_inr
       FROM products p
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON o.id = oi.order_id AND o.order_status != 'Cancelled'
       GROUP BY p.id, p.name, p.slug, p.selling_price_inr, p.is_bestseller
       ORDER BY units_sold DESC, p.is_bestseller DESC
       LIMIT 8`
    );

    const bestsellingProducts = bestsellingProductsRaw.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      selling_price_inr: Number(r.selling_price_inr || 0),
      units_sold: Number(r.units_sold || 0),
      revenue_inr: Number(r.revenue_inr || 0),
    }));

    const revenueByCategoryRaw = await db.queryAll<Record<string, unknown>>(
      `SELECT COALESCE(c.name, 'Uncategorized') as category_name,
              COALESCE(SUM(oi.line_total_inr), 0) as revenue_inr,
              COALESCE(SUM(oi.quantity), 0) as units
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id
       GROUP BY c.id, c.name
       ORDER BY revenue_inr DESC`
    );

    const revenueByCategory = revenueByCategoryRaw.map((r) => ({
      category_name: String(r.category_name),
      revenue_inr: Number(r.revenue_inr || 0),
      units: Number(r.units || 0),
    }));

    return NextResponse.json({
      summary: {
        total_sales,
        total_orders: allOrders.length,
        todays_orders,
        monthly_revenue,
        avg_order_value:
          nonCancelledCount > 0 ? Math.round(total_sales / nonCancelledCount) : 0,
        pending_orders,
        delivered_orders,
        cancelled_orders,
      },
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
