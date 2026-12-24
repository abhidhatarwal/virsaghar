import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";

function escapeCsv(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  try {
    const actor = await requireStaff();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "orders";
    const caps = actor.capabilities || [];
    if (actor.role !== "admin") {
      if (type === "inventory" && !caps.includes("export_inventory")) {
        return NextResponse.json({ error: "Inventory export access required." }, { status: 403 });
      }
      if (
        type !== "inventory" &&
        !caps.includes("export_finance") &&
        !caps.includes("orders_dispatch")
      ) {
        return NextResponse.json({ error: "Order export access required." }, { status: 403 });
      }
    }
    const db = await getDb();

    if (type === "inventory") {
      const rows = await db.queryAll<Record<string, unknown>>(
        `SELECT p.sku, p.name, pv.colour_name, pv.size, pv.sku_variant, pv.stock_quantity, pv.low_stock_threshold, p.selling_price_inr
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         ORDER BY p.name ASC, CAST(pv.size AS INT) ASC`
      );

      const header = "SKU,Product,Colour,Size,VariantSKU,Stock,LowStockThreshold,PriceINR";
      const lines = rows.map((r) =>
        [
          r.sku,
          r.name,
          r.colour_name,
          r.size,
          r.sku_variant,
          r.stock_quantity,
          r.low_stock_threshold,
          r.selling_price_inr,
        ]
          .map(escapeCsv)
          .join(",")
      );

      return new NextResponse([header, ...lines].join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="virsa-ghar-inventory.csv"',
        },
      });
    }

    const rows = await db.queryAll<Record<string, unknown>>(
      `SELECT order_number, created_at, customer_name, customer_email, customer_phone,
              payment_method, payment_status, order_status, subtotal_inr, discount_inr,
              shipping_inr, total_inr, coupon_code, tracking_number
       FROM orders ORDER BY created_at DESC`
    );

    const header =
      "OrderNumber,CreatedAt,CustomerName,Email,Phone,PaymentMethod,PaymentStatus,OrderStatus,SubtotalINR,DiscountINR,ShippingINR,TotalINR,CouponCode,TrackingNumber";
    const lines = rows.map((r) =>
      [
        r.order_number,
        r.created_at,
        r.customer_name,
        r.customer_email,
        r.customer_phone,
        r.payment_method,
        r.payment_status,
        r.order_status,
        r.subtotal_inr,
        r.discount_inr,
        r.shipping_inr,
        r.total_inr,
        r.coupon_code,
        r.tracking_number,
      ]
        .map(escapeCsv)
        .join(",")
    );

    return new NextResponse([header, ...lines].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="virsa-ghar-orders.csv"',
      },
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
