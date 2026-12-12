import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createOrderAtomic, restoreOrderInventory, type CartLineInput } from "@/lib/orders";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/integrations/razorpay";
import { dispatchOrderNotification } from "@/lib/integrations/notifications";
import type { ShippingAddressSnapshot } from "@/lib/types";

export async function POST(req: Request) {
  try {
    ensureSeeded();
    const user = await getCurrentUser();
    const body = (await req.json()) as {
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      shippingAddress?: ShippingAddressSnapshot;
      billingAddress?: ShippingAddressSnapshot | null;
      deliveryMethod?: "standard" | "express" | "cod";
      paymentMethod?: "razorpay" | "cod";
      items?: CartLineInput[];
      couponCode?: string | null;
      giftMessage?: string | null;
      giftPackaging?: boolean;
      idempotencyKey?: string;
    };

    const shipping = body.shippingAddress;
    if (
      !body.customerName?.trim() ||
      !body.customerEmail?.includes("@") ||
      !body.customerPhone?.trim() ||
      !shipping?.house_flat?.trim() ||
      !shipping?.street_locality?.trim() ||
      !shipping?.city?.trim() ||
      !shipping?.state?.trim() ||
      !/^\d{6}$/.test((shipping?.pin_code || "").trim())
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete all required customer details and a valid 6-digit Indian PIN code.",
        },
        { status: 400 }
      );
    }

    const paymentMethod = body.paymentMethod === "cod" ? "cod" : "razorpay";
    const deliveryMethod =
      paymentMethod === "cod"
        ? "cod"
        : body.deliveryMethod === "express"
          ? "express"
          : "standard";

    if (paymentMethod === "razorpay" && !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay live credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID) are not configured yet. Please select Cash on Delivery (if enabled) or configure Razorpay keys in .env.local.",
          code: "RAZORPAY_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const order = createOrderAtomic({
      userId: user?.id || null,
      customerName: body.customerName.trim(),
      customerEmail: body.customerEmail.trim().toLowerCase(),
      customerPhone: body.customerPhone.trim(),
      shippingAddress: {
        ...shipping,
        full_name: body.customerName.trim(),
        phone: body.customerPhone.trim(),
        email: body.customerEmail.trim().toLowerCase(),
        country: shipping.country || "India",
      },
      billingAddress: body.billingAddress || null,
      deliveryMethod,
      paymentMethod,
      items: body.items || [],
      couponCode: body.couponCode || null,
      giftMessage: body.giftMessage?.trim() || null,
      giftPackaging: Boolean(body.giftPackaging),
      idempotencyKey: body.idempotencyKey,
    });

    if (paymentMethod === "razorpay") {
      try {
        const rpOrder = await createRazorpayOrder({
          amountInr: order.total_inr,
          receipt: order.order_number,
          notes: {
            virsa_order_id: order.id,
            order_number: order.order_number,
          },
        });

        const db = getDb();
        db.prepare(
          `INSERT INTO payments (id, order_id, gateway, gateway_order_id, amount_inr, currency, status)
           VALUES (?, ?, 'razorpay', ?, ?, 'INR', 'created')`
        ).run(crypto.randomUUID(), order.id, rpOrder.id, order.total_inr);

        return NextResponse.json({
          order,
          razorpay: {
            orderId: rpOrder.id,
            amount: rpOrder.amount,
            currency: rpOrder.currency,
            keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          },
        });
      } catch (rpErr) {
        // Restore inventory if payment gateway order creation failed
        const db = getDb();
        restoreOrderInventory(order.id);
        db.prepare(
          "UPDATE orders SET payment_status = 'failed', order_status = 'Cancelled', updated_at = datetime('now') WHERE id = ?"
        ).run(order.id);
        db.prepare(
          "INSERT INTO order_status_history (id, order_id, status, note, changed_by) VALUES (?, ?, 'Cancelled', ?, 'system')"
        ).run(
          crypto.randomUUID(),
          order.id,
          rpErr instanceof Error ? rpErr.message : "Razorpay order initiation failed"
        );
        return NextResponse.json(
          {
            error:
              rpErr instanceof Error
                ? rpErr.message
                : "Unable to initiate Razorpay payment.",
          },
          { status: 502 }
        );
      }
    }

    // Cash on Delivery confirmed immediately
    await dispatchOrderNotification({
      orderId: order.id,
      orderNumber: order.order_number,
      email: order.customer_email,
      phone: order.customer_phone,
      eventType: "order_confirmation",
      subject: `VIRSA GHAR — Order Confirmed (${order.order_number})`,
      message: `Thank you ${order.customer_name} for shopping with VIRSA GHAR. Your Cash on Delivery order ${order.order_number} (Total: ₹${order.total_inr.toLocaleString("en-IN")}) has been placed.`,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 400 }
    );
  }
}
