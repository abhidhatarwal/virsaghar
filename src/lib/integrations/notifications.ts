import crypto from "node:crypto";
import { getDb } from "../db";

export async function dispatchOrderNotification(params: {
  orderId: string;
  orderNumber: string;
  email: string;
  phone?: string;
  eventType:
    | "order_confirmation"
    | "payment_confirmation"
    | "order_shipped"
    | "order_delivered"
    | "order_cancelled";
  subject: string;
  message: string;
}): Promise<void> {
  const db = await getDb();

  // 1. Email via Resend if configured
  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM || "Virsa Ghar <orders@virsaghar.in>";

  let emailStatus = "pending_provider_config";
  let emailDetail = "Set RESEND_API_KEY in .env.local to dispatch live transactional emails.";

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [params.email],
          subject: params.subject,
          text: params.message,
        }),
      });
      emailStatus = res.ok ? "sent" : `failed_${res.status}`;
      emailDetail = res.ok ? "Dispatched via Resend" : await res.text();
    } catch (e) {
      emailStatus = "error";
      emailDetail = e instanceof Error ? e.message : "Email dispatch error";
    }
  }

  await db.execute(
    `INSERT INTO notification_logs (id, order_id, channel, recipient, event_type, status, detail)
     VALUES (?, ?, 'email', ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      params.orderId,
      params.email,
      params.eventType,
      emailStatus,
      emailDetail,
    ]
  );

  // 2. WhatsApp Business Cloud API (optional)
  if (params.phone) {
    const waToken = process.env.WHATSAPP_API_TOKEN;
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    let waStatus = "pending_provider_config";
    let waDetail =
      "Set WHATSAPP_API_TOKEN & WHATSAPP_PHONE_NUMBER_ID to enable WhatsApp notifications.";

    if (waToken && waPhoneId) {
      try {
        const cleanPhone = params.phone.replace(/[^\d]/g, "");
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${waPhoneId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${waToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: cleanPhone,
              type: "text",
              text: { body: `${params.subject}\n\n${params.message}` },
            }),
          }
        );
        waStatus = res.ok ? "sent" : `failed_${res.status}`;
        waDetail = res.ok ? "Dispatched via WhatsApp Cloud API" : await res.text();
      } catch (e) {
        waStatus = "error";
        waDetail = e instanceof Error ? e.message : "WhatsApp dispatch error";
      }
    }

    await db.execute(
      `INSERT INTO notification_logs (id, order_id, channel, recipient, event_type, status, detail)
       VALUES (?, ?, 'whatsapp', ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        params.orderId,
        params.phone,
        params.eventType,
        waStatus,
        waDetail,
      ]
    );
  }
}
