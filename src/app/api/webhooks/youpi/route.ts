import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, withTransaction } from "@/lib/db";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import { verifyYoupiWebhook } from "@/lib/integrations/youpi";
import { restoreOrderInventory } from "@/lib/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ACCEPTED_PAID_METHODS = new Set(["UPI", "CASH_COUNTER", "CARD_COUNTER"]);
const FAILURE_EVENTS = new Set(["FAILED", "EXPIRED", "CANCELLED"]);

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`youpi-webhook:${ip}`, 120, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const rawBody = await req.text();
    if (!rawBody || rawBody.length > 128_000) {
      return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
    }

    let payload;
    try {
      payload = verifyYoupiWebhook({
        rawBody,
        signatureHeader: req.headers.get("x-gateway-signature"),
        signatureV2Header: req.headers.get("x-gateway-signature-v2"),
        timestampHeader: req.headers.get("x-gateway-timestamp"),
        deliveryIdHeader: req.headers.get("x-gateway-delivery-id"),
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const deliveryId =
      req.headers.get("x-gateway-delivery-id") || payload.deliveryId || "";
    const event = String(payload.event || "").toUpperCase();
    const method = String(payload.method || "UPI").toUpperCase();
    const virsaOrderId =
      typeof payload.metadata?.virsaOrderId === "string"
        ? payload.metadata.virsaOrderId
        : "";

    const db = await getDb();

    // Idempotency check by deliveryId
    if (deliveryId) {
      const seenDelivery = await db.queryOne<{ id: string }>(
        "SELECT id FROM payments WHERE gateway_signature = ? LIMIT 1",
        [deliveryId]
      );
      if (seenDelivery) {
        return NextResponse.json({ received: true, duplicate: true });
      }
    }

    const orderRow = virsaOrderId
      ? await db.queryOne<Record<string, unknown>>(
          "SELECT * FROM orders WHERE id = ?",
          [virsaOrderId]
        )
      : await db.queryOne<Record<string, unknown>>(
          "SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)",
          [String(payload.orderId || "")]
        );

    if (!orderRow) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const orderId = String(orderRow.id);
    const expectedPaise = Number(orderRow.total_inr) * 100;
    const receivedPaise = Number(payload.amountPaise);
    if (!Number.isFinite(receivedPaise) || receivedPaise !== expectedPaise) {
      return NextResponse.json(
        { error: "Webhook amount mismatch." },
        { status: 400 }
      );
    }

    const payRow = await db.queryOne<Record<string, unknown>>(
      "SELECT id FROM payments WHERE order_id = ? AND gateway = 'youpi' ORDER BY created_at DESC LIMIT 1",
      [orderId]
    );
    if (payRow && String(payRow.gateway_order_id || "") && payload.paymentId) {
      // Ensure paymentId matches the issued gateway session if recorded
      const fullPay = await db.queryOne<{ gateway_order_id: string | null }>(
        "SELECT gateway_order_id FROM payments WHERE id = ?",
        [String(payRow.id)]
      );
      if (
        fullPay?.gateway_order_id &&
        fullPay.gateway_order_id !== payload.paymentId
      ) {
        return NextResponse.json({ error: "Payment ID mismatch." }, { status: 400 });
      }
    }

    if (event === "SUCCESS" && ACCEPTED_PAID_METHODS.has(method)) {
      if (orderRow.payment_status === "paid") {
        return NextResponse.json({ received: true, duplicate: true });
      }

      const utrRef = payload.utr || payload.paymentId;
      await withTransaction(async (tx) => {
        await tx.execute(
          `UPDATE orders
           SET payment_status = 'paid', order_status = 'Payment Confirmed', updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [orderId]
        );

        await tx.execute(
          `UPDATE payments
           SET gateway_payment_id = ?, gateway_signature = ?, status = 'captured', raw_payload_json = ?
           WHERE order_id = ? AND gateway = 'youpi'`,
          [utrRef, deliveryId || req.headers.get("x-gateway-signature") || "", rawBody, orderId]
        );

        await tx.execute(
          `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
           VALUES (?, ?, 'Payment Confirmed', ?, 'youpi-pg')`,
          [
            crypto.randomUUID(),
            orderId,
            `YouPI ${method} payment confirmed (Ref: ${utrRef}).`,
          ]
        );
      });

      await dispatchOrderNotification({
        orderId,
        orderNumber: String(orderRow.order_number),
        email: String(orderRow.customer_email),
        phone: String(orderRow.customer_phone),
        eventType: "payment_confirmation",
        subject: `VIRSA GHAR — Payment Confirmed (${String(orderRow.order_number)})`,
        message: `Sat Sri Akal ${String(orderRow.customer_name)},\n\nYour payment of ₹${Number(orderRow.total_inr).toLocaleString("en-IN")} via YouPI (${method}${payload.utr ? ` · UTR ${payload.utr}` : ""}) for order ${String(orderRow.order_number)} has been confirmed.`,
      });

      return NextResponse.json({ received: true, status: "paid" });
    }

    if (event === "MANUAL_REVIEW") {
      await withTransaction(async (tx) => {
        await tx.execute(
          `UPDATE payments
           SET gateway_payment_id = ?, gateway_signature = ?, status = 'manual_review', raw_payload_json = ?
           WHERE order_id = ? AND gateway = 'youpi'`,
          [
            payload.utr || payload.paymentId,
            deliveryId || "",
            rawBody,
            orderId,
          ]
        );
        await tx.execute(
          `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
           VALUES (?, ?, 'Order Placed', ?, 'youpi-pg')`,
          [
            crypto.randomUUID(),
            orderId,
            `UPI UTR submitted (${payload.utr || "pending"}); awaiting Virsa Ghar bank verification.`,
          ]
        );
      });
      return NextResponse.json({ received: true, status: "manual_review" });
    }

    if (FAILURE_EVENTS.has(event) && orderRow.payment_status === "pending") {
      await withTransaction(async (tx) => {
        await restoreOrderInventory(orderId, tx);
        await tx.execute(
          "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          [orderId]
        );
        await tx.execute(
          `UPDATE payments SET status = 'failed', gateway_signature = ?, raw_payload_json = ?
           WHERE order_id = ? AND gateway = 'youpi'`,
          [deliveryId || "", rawBody, orderId]
        );
        await tx.execute(
          "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'youpi-pg')",
          [
            crypto.randomUUID(),
            orderId,
            `YouPI payment ${event.toLowerCase()}. Inventory restored.`,
          ]
        );
      });
      return NextResponse.json({ received: true, status: "cancelled" });
    }

    return NextResponse.json({ received: true, ignored: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to process YouPI webhook." },
      { status: 500 }
    );
  }
}
