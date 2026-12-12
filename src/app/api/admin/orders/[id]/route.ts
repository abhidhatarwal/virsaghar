import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb, withTransaction } from "@/lib/db";
import { hydrateOrder, restoreOrderInventory } from "@/lib/orders";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = (await req.json()) as {
      order_status?: string;
      payment_status?: string;
      tracking_number?: string;
      shipping_partner?: string;
      tracking_url?: string;
      note?: string;
    };

    const db = getDb();
    const existing = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = withTransaction((tx) => {
      const nextStatus = body.order_status || String(existing.order_status);
      const nextPaymentStatus = body.payment_status || String(existing.payment_status);

      // Restore inventory if transitioning to Cancelled from a non-cancelled status
      if (
        nextStatus === "Cancelled" &&
        existing.order_status !== "Cancelled"
      ) {
        restoreOrderInventory(id);
      }

      tx.prepare(
        `UPDATE orders SET
          order_status = ?,
          payment_status = ?,
          tracking_number = COALESCE(?, tracking_number),
          shipping_partner = COALESCE(?, shipping_partner),
          tracking_url = COALESCE(?, tracking_url),
          updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        nextStatus,
        nextPaymentStatus,
        body.tracking_number !== undefined ? body.tracking_number || null : null,
        body.shipping_partner !== undefined ? body.shipping_partner || null : null,
        body.tracking_url !== undefined ? body.tracking_url || null : null,
        id
      );

      tx.prepare(
        `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
         VALUES (?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        id,
        nextStatus,
        body.note?.trim() || `Status updated to ${nextStatus}`,
        admin.email
      );

      const row = tx
        .prepare("SELECT * FROM orders WHERE id = ?")
        .get(id) as Record<string, unknown>;
      return hydrateOrder(row);
    });

    if (
      updated.order_status === "Shipped" ||
      updated.order_status === "Delivered" ||
      updated.order_status === "Cancelled"
    ) {
      const eventType =
        updated.order_status === "Shipped"
          ? "order_shipped"
          : updated.order_status === "Delivered"
            ? "order_delivered"
            : "order_cancelled";
      await dispatchOrderNotification({
        orderId: updated.id,
        orderNumber: updated.order_number,
        email: updated.customer_email,
        phone: updated.customer_phone,
        eventType,
        subject: `VIRSA GHAR — Order ${updated.order_number} (${updated.order_status})`,
        message: `Your order ${updated.order_number} is now ${updated.order_status}.${
          updated.tracking_number
            ? ` Tracking ID: ${updated.tracking_number} (${updated.shipping_partner || "Courier"}).`
            : ""
        }`,
      });
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
