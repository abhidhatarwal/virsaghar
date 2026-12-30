import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb, withTransaction } from "@/lib/db";
import { hydrateOrder, restoreOrderInventory } from "@/lib/orders";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import { logStaffActivity } from "@/lib/portal";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireStaff();
    const { id } = await context.params;
    const body = (await req.json()) as {
      order_status?: string;
      payment_status?: string;
      tracking_number?: string;
      shipping_partner?: string;
      tracking_url?: string;
      note?: string;
    };

    const isFinanceAction =
      Boolean(body.payment_status) ||
      body.order_status === "Cancelled" ||
      body.order_status === "Refunded";
    const isDispatchAction =
      Boolean(body.tracking_number) ||
      Boolean(body.shipping_partner) ||
      ["Processing", "Packed", "Shipped", "Out for Delivery", "Delivered"].includes(
        body.order_status || ""
      );

    if (admin.role !== "admin") {
      const caps = admin.capabilities || [];
      if (isFinanceAction && !caps.includes("orders_finance")) {
        return NextResponse.json(
          { error: "Finance & Accounts or Co-Founder access required for refunds/cancellations." },
          { status: 403 }
        );
      }
      if (isDispatchAction && !caps.includes("orders_dispatch")) {
        return NextResponse.json(
          { error: "Inventory & Dispatch or Co-Founder access required for fulfillment updates." },
          { status: 403 }
        );
      }
      if (!isFinanceAction && !isDispatchAction && !caps.includes("orders_read")) {
        return NextResponse.json({ error: "Order support access required." }, { status: 403 });
      }
    }

    const db = await getDb();
    const existing = await db.queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [id]
    );

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = await withTransaction(async (tx) => {
      const nextStatus =
        body.order_status ||
        (body.payment_status === "paid" && existing.order_status === "Order Placed"
          ? "Payment Confirmed"
          : String(existing.order_status));
      const nextPaymentStatus = body.payment_status || String(existing.payment_status);

      if (nextStatus === "Cancelled" && existing.order_status !== "Cancelled") {
        await restoreOrderInventory(id, tx);
      }

      if (nextPaymentStatus === "paid") {
        await tx.execute(
          "UPDATE payments SET status = 'captured' WHERE order_id = ?",
          [id]
        );
      } else if (nextPaymentStatus === "refunded") {
        await tx.execute(
          "UPDATE payments SET status = 'refunded' WHERE order_id = ?",
          [id]
        );
      }

      await tx.execute(
        `UPDATE orders SET
          order_status = ?,
          payment_status = ?,
          tracking_number = COALESCE(?, tracking_number),
          shipping_partner = COALESCE(?, shipping_partner),
          tracking_url = COALESCE(?, tracking_url),
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          nextStatus,
          nextPaymentStatus,
          body.tracking_number !== undefined ? body.tracking_number || null : null,
          body.shipping_partner !== undefined ? body.shipping_partner || null : null,
          body.tracking_url !== undefined ? body.tracking_url || null : null,
          id,
        ]
      );

      await tx.execute(
        `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
         VALUES (?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          id,
          nextStatus,
          body.note?.trim() || `Status updated to ${nextStatus}`,
          admin.email,
        ]
      );

      const row = await tx.queryOne<Record<string, unknown>>(
        "SELECT * FROM orders WHERE id = ?",
        [id]
      );
      return hydrateOrder(row!, tx);
    });

    if (
      updated.payment_status === "paid" &&
      existing.payment_status !== "paid"
    ) {
      await dispatchOrderNotification({
        orderId: updated.id,
        orderNumber: updated.order_number,
        email: updated.customer_email,
        phone: updated.customer_phone,
        eventType: "payment_confirmation",
        subject: `VIRSA GHAR — Payment Verified (${updated.order_number})`,
        message: `Sat Sri Akal ${updated.customer_name},\n\nWe have verified your payment of ₹${updated.total_inr.toLocaleString("en-IN")} for order ${updated.order_number}. Your order is now confirmed for dispatch.`,
      });
    }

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

    await logStaffActivity({
      actorEmail: admin.email,
      actorName: admin.full_name,
      department: admin.department || "executive",
      action: `Order Updated (${updated.order_status})`,
      target: updated.order_number,
      details: body.tracking_number
        ? `Tracking: ${body.tracking_number}`
        : `Payment: ${updated.payment_status}`,
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
