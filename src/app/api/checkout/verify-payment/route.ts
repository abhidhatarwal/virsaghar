import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, withTransaction } from "@/lib/db";
import { verifyRazorpaySignature } from "@/lib/integrations/razorpay";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import { hydrateOrder, restoreOrderInventory } from "@/lib/orders";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      action?: "verify" | "failed";
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      reason?: string;
    };

    if (!body.orderId) {
      return NextResponse.json({ error: "orderId is required." }, { status: 400 });
    }

    const db = await getDb();
    const orderRow = await db.queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [body.orderId]
    );

    if (!orderRow) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (body.action === "failed") {
      if (orderRow.payment_status === "pending") {
        await withTransaction(async (tx) => {
          await restoreOrderInventory(body.orderId!, tx);
          await tx.execute(
            "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [body.orderId!]
          );
          await tx.execute("UPDATE payments SET status = 'failed' WHERE order_id = ?", [
            body.orderId!,
          ]);
          await tx.execute(
            "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'system')",
            [
              crypto.randomUUID(),
              body.orderId!,
              `Payment failed: ${body.reason || "Customer cancelled or payment declined"}`,
            ]
          );
        });
      }
      return NextResponse.json({ ok: false, status: "failed" });
    }

    if (
      !body.razorpay_order_id ||
      !body.razorpay_payment_id ||
      !body.razorpay_signature
    ) {
      return NextResponse.json(
        { error: "Incomplete Razorpay verification payload." },
        { status: 400 }
      );
    }

    if (orderRow.payment_status === "paid") {
      return NextResponse.json({ ok: true, order: await hydrateOrder(orderRow) });
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid payment signature. Order was not confirmed." },
        { status: 400 }
      );
    }

    const updatedOrder = await withTransaction(async (tx) => {
      await tx.execute(
        `UPDATE orders
         SET payment_status = 'paid', order_status = 'Payment Confirmed', updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [body.orderId!]
      );

      await tx.execute(
        `UPDATE payments
         SET gateway_payment_id = ?, gateway_signature = ?, status = 'captured'
         WHERE order_id = ? AND gateway_order_id = ?`,
        [
          body.razorpay_payment_id!,
          body.razorpay_signature!,
          body.orderId!,
          body.razorpay_order_id!,
        ]
      );

      await tx.execute(
        `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
         VALUES (?, ?, 'Payment Confirmed', ?, 'razorpay')`,
        [
          crypto.randomUUID(),
          body.orderId!,
          `Razorpay payment verified (${body.razorpay_payment_id!}).`,
        ]
      );

      const refreshed = await tx.queryOne<Record<string, unknown>>(
        "SELECT * FROM orders WHERE id = ?",
        [body.orderId!]
      );
      return hydrateOrder(refreshed!, tx);
    });

    await dispatchOrderNotification({
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.order_number,
      email: updatedOrder.customer_email,
      phone: updatedOrder.customer_phone,
      eventType: "payment_confirmation",
      subject: `VIRSA GHAR — Payment Confirmed (${updatedOrder.order_number})`,
      message: `Your payment of ₹${updatedOrder.total_inr.toLocaleString("en-IN")} for order ${updatedOrder.order_number} is confirmed.`,
    });

    return NextResponse.json({ ok: true, order: updatedOrder });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification error" },
      { status: 500 }
    );
  }
}
