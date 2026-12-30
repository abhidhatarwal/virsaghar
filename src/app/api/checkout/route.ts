import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createOrderAtomic, restoreOrderInventory, type CartLineInput } from "@/lib/orders";
import {
  createBuiltinUpiSession,
  createYoupiPaymentSession,
  isExternalYoupiConfigured,
  isYoupiConfigured,
} from "@/lib/integrations/youpi";
import { getSiteSettings } from "@/lib/settings";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  sanitizeEmail,
  sanitizeMultilineText,
  sanitizePhone,
  sanitizeText,
} from "@/lib/sanitize";
import type { ShippingAddressSnapshot } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`checkout:${ip}`, 20, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many checkout requests. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    await ensureSeeded();
    const user = await getCurrentUser();
    const body = (await req.json()) as {
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      shippingAddress?: ShippingAddressSnapshot;
      billingAddress?: ShippingAddressSnapshot | null;
      deliveryMethod?: "standard" | "express" | "cod";
      paymentMethod?: "youpi" | "cod";
      items?: CartLineInput[];
      couponCode?: string | null;
      giftMessage?: string | null;
      giftPackaging?: boolean;
      idempotencyKey?: string;
    };

    const customerName = sanitizeText(body.customerName, 100);
    const customerEmail = sanitizeEmail(body.customerEmail);
    const customerPhone = sanitizePhone(body.customerPhone, 20);
    const shipping = body.shippingAddress;
    const houseFlat = sanitizeText(shipping?.house_flat, 120);
    const streetLocality = sanitizeText(shipping?.street_locality, 180);
    const landmark = sanitizeText(shipping?.landmark, 120);
    const city = sanitizeText(shipping?.city, 80);
    const state = sanitizeText(shipping?.state, 80);
    const pinCode = sanitizeText(shipping?.pin_code, 10);

    if (
      !customerName ||
      !customerEmail ||
      !customerPhone ||
      !houseFlat ||
      !streetLocality ||
      !city ||
      !state ||
      !/^\d{6}$/.test(pinCode)
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete all required customer details and a valid 6-digit Indian PIN code.",
        },
        { status: 400 }
      );
    }

    const paymentMethod = body.paymentMethod === "cod" ? "cod" : "youpi";
    const deliveryMethod =
      paymentMethod === "cod"
        ? "cod"
        : body.deliveryMethod === "express"
          ? "express"
          : "standard";

    const settings = await getSiteSettings();

    if (paymentMethod === "youpi" && !isYoupiConfigured(settings)) {
      return NextResponse.json(
        {
          error:
            "Online UPI checkout is not yet activated in Store Settings. Please select Cash on Delivery or configure a business UPI ID in Admin -> Store Settings.",
          code: "YOUPI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const order = await createOrderAtomic({
      userId: user?.id || null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress: {
        full_name: customerName,
        phone: customerPhone,
        email: customerEmail,
        house_flat: houseFlat,
        street_locality: streetLocality,
        landmark: landmark || undefined,
        city,
        state,
        pin_code: pinCode,
        country: sanitizeText(shipping?.country, 60) || "India",
      },
      billingAddress: body.billingAddress || null,
      deliveryMethod,
      paymentMethod,
      items: body.items || [],
      couponCode: body.couponCode ? sanitizeText(body.couponCode, 40) : null,
      giftMessage: body.giftMessage ? sanitizeMultilineText(body.giftMessage, 400) : null,
      giftPackaging: Boolean(body.giftPackaging),
      idempotencyKey: body.idempotencyKey ? sanitizeText(body.idempotencyKey, 80) : undefined,
    });

    if (paymentMethod === "youpi") {
      try {
        const db = await getDb();

        if (isExternalYoupiConfigured()) {
          const siteBase = (
            process.env.NEXT_PUBLIC_SITE_URL || "https://www.virsaghar.shop"
          ).replace(/\/$/, "");
          const session = await createYoupiPaymentSession({
            orderId: order.order_number,
            amountInr: order.total_inr,
            returnUrl: `${siteBase}/checkout?youpi_order=${encodeURIComponent(order.id)}`,
            customerName,
            customerEmail,
            customerPhone,
            idempotencyKey: order.id,
            metadata: {
              virsaOrderId: order.id,
              orderNumber: order.order_number,
            },
          });

          const existingPay = await db.queryOne<{ id: string }>(
            "SELECT id FROM payments WHERE order_id = ? AND gateway_order_id = ?",
            [order.id, session.paymentId]
          );
          if (!existingPay) {
            await db.execute(
              `INSERT INTO payments (id, order_id, gateway, gateway_order_id, amount_inr, currency, status)
               VALUES (?, ?, 'youpi', ?, ?, 'INR', 'created')`,
              [crypto.randomUUID(), order.id, session.paymentId, order.total_inr]
            );
          }

          return NextResponse.json({
            order,
            youpi: {
              paymentId: session.paymentId,
              checkoutUrl: session.checkoutUrl,
              status: session.status,
            },
          });
        }

        const builtinSession = createBuiltinUpiSession({
          orderNumber: order.order_number,
          amountInr: order.total_inr,
          settings,
        });

        await db.execute(
          `INSERT INTO payments (id, order_id, gateway, gateway_order_id, amount_inr, currency, status, raw_payload_json)
           VALUES (?, ?, 'youpi', ?, ?, 'INR', 'created', ?)`,
          [
            crypto.randomUUID(),
            order.id,
            builtinSession.paymentId,
            order.total_inr,
            JSON.stringify({
              provider: "builtin_upi",
              payeeVpa: builtinSession.payeeVpa,
              expiresAt: builtinSession.expiresAt,
            }),
          ]
        );

        return NextResponse.json({
          order,
          builtinUpi: builtinSession,
        });
      } catch (err) {
        const db = await getDb();
        await restoreOrderInventory(order.id);
        await db.execute(
          "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          [order.id]
        );
        await db.execute(
          "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'system')",
          [
            crypto.randomUUID(),
            order.id,
            err instanceof Error ? err.message : "YouPI UPI session creation failed",
          ]
        );
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? err.message
                : "Unable to initiate YouPI UPI payment session.",
          },
          { status: 502 }
        );
      }
    }

    await dispatchOrderNotification({
      orderId: order.id,
      orderNumber: order.order_number,
      email: order.customer_email,
      phone: order.customer_phone,
      eventType: "order_confirmation",
      subject: `VIRSA GHAR — Order Confirmed (${order.order_number})`,
      message: `Sat Sri Akal ${order.customer_name},\n\nThank you for your Cash on Delivery order ${order.order_number} (Total: ₹${order.total_inr.toLocaleString("en-IN")}). We will prepare your juttis for dispatch shortly.`,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 400 }
    );
  }
}
