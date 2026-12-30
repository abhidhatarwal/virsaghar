import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, withTransaction } from "@/lib/db";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import {
  getYoupiPaymentStatus,
  isExternalYoupiConfigured,
} from "@/lib/integrations/youpi";
import { isValidUpiUtr } from "@/lib/integrations/upi-qr";
import { hydrateOrder, restoreOrderInventory } from "@/lib/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";

const ACCEPTED_PAID_METHODS = new Set(["UPI", "CASH_COUNTER", "CARD_COUNTER"]);
const FAILURE_STATUSES = new Set(["FAILED", "EXPIRED", "CANCELLED"]);

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`youpi-status:${ip}`, 90, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Polling rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(req.url);
  const orderId = sanitizeText(searchParams.get("orderId"), 80);
  const paymentId = sanitizeText(searchParams.get("paymentId"), 80);

  if (!orderId || !paymentId) {
    return NextResponse.json(
      { error: "orderId and paymentId are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const payRow = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM payments WHERE order_id = ? AND gateway = 'youpi' AND gateway_order_id = ? LIMIT 1",
    [orderId, paymentId]
  );
  if (!payRow) {
    return NextResponse.json({ error: "Payment session not found." }, { status: 404 });
  }

  const orderRow = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ?",
    [orderId]
  );
  if (!orderRow) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (orderRow.payment_status === "paid") {
    return NextResponse.json({
      paymentStatus: "paid",
      gatewayStatus: "SUCCESS",
      order: await hydrateOrder(orderRow),
    });
  }

  if (orderRow.payment_status === "failed") {
    return NextResponse.json({
      paymentStatus: "failed",
      gatewayStatus: "FAILED",
    });
  }

  if (String(payRow.status) === "manual_review") {
    return NextResponse.json({
      paymentStatus: "manual_review",
      gatewayStatus: "MANUAL_REVIEW",
      order: await hydrateOrder(orderRow),
    });
  }

  // Fallback server-to-server status poll when external YouPI-PG webhook hasn't arrived yet
  if (isExternalYoupiConfigured()) {
    try {
      const lookup = await getYoupiPaymentStatus(paymentId);
      const gwStatus = String(lookup.status || "").toUpperCase();
      const gwMethod = String(lookup.method || "UPI").toUpperCase();
      const expectedPaise = Number(orderRow.total_inr) * 100;

      if (
        gwStatus === "SUCCESS" &&
        ACCEPTED_PAID_METHODS.has(gwMethod) &&
        Number(lookup.amountPaise) === expectedPaise
      ) {
        const updatedOrder = await withTransaction(async (tx) => {
          await tx.execute(
            `UPDATE orders
             SET payment_status = 'paid', order_status = 'Payment Confirmed', updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [orderId]
          );
          await tx.execute(
            `UPDATE payments SET status = 'captured', gateway_payment_id = ? WHERE id = ?`,
            [paymentId, String(payRow.id)]
          );
          await tx.execute(
            `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
             VALUES (?, ?, 'Payment Confirmed', ?, 'youpi-sync')`,
            [
              crypto.randomUUID(),
              orderId,
              `YouPI ${gwMethod} payment verified via server check (${paymentId}).`,
            ]
          );
          const refreshed = await tx.queryOne<Record<string, unknown>>(
            "SELECT * FROM orders WHERE id = ?",
            [orderId]
          );
          return hydrateOrder(refreshed!, tx);
        });

        await dispatchOrderNotification({
          orderId,
          orderNumber: updatedOrder.order_number,
          email: updatedOrder.customer_email,
          phone: updatedOrder.customer_phone,
          eventType: "payment_confirmation",
          subject: `VIRSA GHAR — Payment Confirmed (${updatedOrder.order_number})`,
          message: `Sat Sri Akal ${updatedOrder.customer_name},\n\nWe have verified your payment of ₹${updatedOrder.total_inr.toLocaleString("en-IN")} via YouPI (${gwMethod}) for order ${updatedOrder.order_number}. Your order is now being prepared for dispatch.`,
        });

        return NextResponse.json({
          paymentStatus: "paid",
          gatewayStatus: "SUCCESS",
          order: updatedOrder,
        });
      }

      if (gwStatus === "MANUAL_REVIEW") {
        await db.execute("UPDATE payments SET status = 'manual_review' WHERE id = ?", [
          String(payRow.id),
        ]);
        return NextResponse.json({
          paymentStatus: "manual_review",
          gatewayStatus: "MANUAL_REVIEW",
          order: await hydrateOrder(orderRow),
        });
      }

      if (FAILURE_STATUSES.has(gwStatus)) {
        await withTransaction(async (tx) => {
          await restoreOrderInventory(orderId, tx);
          await tx.execute(
            "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [orderId]
          );
          await tx.execute("UPDATE payments SET status = 'failed' WHERE id = ?", [
            String(payRow.id),
          ]);
          await tx.execute(
            "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'youpi-sync')",
            [
              crypto.randomUUID(),
              orderId,
              `YouPI payment ${gwStatus.toLowerCase()}. Inventory restored.`,
            ]
          );
        });
        return NextResponse.json({
          paymentStatus: "failed",
          gatewayStatus: gwStatus,
        });
      }

      return NextResponse.json({
        paymentStatus: "pending",
        gatewayStatus: gwStatus || "INITIATED",
      });
    } catch {
      // Gateway temporarily unreachable — return current pending DB state
    }
  }

  return NextResponse.json({
    paymentStatus: "pending",
    gatewayStatus: "INITIATED",
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`youpi-cancel:${ip}`, 20, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as {
    orderId?: string;
    paymentId?: string;
    reason?: string;
  };
  const orderId = sanitizeText(body.orderId, 80);
  const paymentId = sanitizeText(body.paymentId, 80);

  if (!orderId || !paymentId) {
    return NextResponse.json(
      { error: "orderId and paymentId are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const orderRow = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ?",
    [orderId]
  );
  const payRow = await db.queryOne<{ id: string }>(
    "SELECT id FROM payments WHERE order_id = ? AND gateway = 'youpi' AND gateway_order_id = ?",
    [orderId, paymentId]
  );

  const user = await getCurrentUser();
  const ownsOrder = Boolean(
    user &&
      orderRow &&
      ((orderRow.user_id && String(orderRow.user_id) === user.id) ||
        user.role === "admin")
  );

  if (!orderRow || (!payRow && !ownsOrder)) {
    return NextResponse.json(
      { error: "Unauthorized cancellation request." },
      { status: 403 }
    );
  }

  if (orderRow.payment_status === "pending") {
    await withTransaction(async (tx) => {
      await restoreOrderInventory(orderId, tx);
      await tx.execute(
        "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [orderId]
      );
      await tx.execute("UPDATE payments SET status = 'failed' WHERE order_id = ?", [
        orderId,
      ]);
      await tx.execute(
        "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'customer')",
        [
          crypto.randomUUID(),
          orderId,
          sanitizeText(body.reason, 200) || "Cancelled before UPI payment completion.",
        ]
      );
    });
  }

  return NextResponse.json({ ok: true, status: "cancelled" });
}

export async function PATCH(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`youpi-utr:${ip}`, 20, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as {
    orderId?: string;
    paymentId?: string;
    utr?: string;
  };
  const orderId = sanitizeText(body.orderId, 80);
  const paymentId = sanitizeText(body.paymentId, 80);
  const utr = sanitizeText(body.utr, 32).toUpperCase();

  if (!orderId || !paymentId) {
    return NextResponse.json(
      { error: "orderId and paymentId are required." },
      { status: 400 }
    );
  }

  if (!isValidUpiUtr(utr)) {
    return NextResponse.json(
      { error: "Please enter a valid 12-digit UPI Reference / UTR number." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const payRow = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM payments WHERE order_id = ? AND gateway = 'youpi' AND gateway_order_id = ? LIMIT 1",
    [orderId, paymentId]
  );
  if (!payRow) {
    return NextResponse.json({ error: "Payment session not found." }, { status: 404 });
  }

  const orderRow = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ?",
    [orderId]
  );
  if (!orderRow) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (orderRow.payment_status === "paid") {
    return NextResponse.json({
      paymentStatus: "paid",
      gatewayStatus: "SUCCESS",
      order: await hydrateOrder(orderRow),
    });
  }

  if (orderRow.payment_status === "failed") {
    return NextResponse.json(
      { error: "This payment session was cancelled or expired. Please place a new order." },
      { status: 400 }
    );
  }

  const duplicateUtr = await db.queryOne<{ id: string }>(
    "SELECT id FROM payments WHERE gateway_payment_id = ? AND order_id != ? AND status IN ('manual_review', 'captured')",
    [utr, orderId]
  );
  if (duplicateUtr) {
    return NextResponse.json(
      { error: "This UTR / Reference number has already been submitted for another order." },
      { status: 409 }
    );
  }

  const updatedOrder = await withTransaction(async (tx) => {
    await tx.execute(
      "UPDATE payments SET status = 'manual_review', gateway_payment_id = ? WHERE id = ?",
      [utr, String(payRow.id)]
    );
    await tx.execute(
      "UPDATE orders SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [orderId]
    );
    await tx.execute(
      `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
       VALUES (?, ?, 'Order Placed', ?, 'customer')`,
      [
        crypto.randomUUID(),
        orderId,
        `Customer submitted UPI UTR ${utr} for verification.`,
      ]
    );
    const refreshed = await tx.queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [orderId]
    );
    return hydrateOrder(refreshed!, tx);
  });

  await dispatchOrderNotification({
    orderId,
    orderNumber: updatedOrder.order_number,
    email: updatedOrder.customer_email,
    phone: updatedOrder.customer_phone,
    eventType: "order_confirmation",
    subject: `VIRSA GHAR — UPI Reference Received (${updatedOrder.order_number})`,
    message: `Sat Sri Akal ${updatedOrder.customer_name},\n\nWe received your UPI Reference / UTR (${utr}) for order ${updatedOrder.order_number} (₹${updatedOrder.total_inr.toLocaleString("en-IN")}). Our team is verifying the transfer and will send your confirmation shortly.`,
  });

  return NextResponse.json({
    paymentStatus: "manual_review",
    gatewayStatus: "MANUAL_REVIEW",
    utr,
    order: updatedOrder,
  });
}
