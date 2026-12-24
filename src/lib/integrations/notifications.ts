import crypto from "node:crypto";
import { getDb } from "../db";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBrandEmailHtml(params: {
  eyebrow: string;
  heading: string;
  bodyText: string;
  ctaLabel?: string;
  ctaHref?: string;
}): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.virsaghar.shop").replace(
    /\/$/,
    ""
  );
  const safeBody = escapeHtml(params.bodyText).replace(/\n/g, "<br/>");
  const ctaBlock =
    params.ctaLabel && params.ctaHref
      ? `<div style="margin-top:24px;"><a href="${escapeHtml(
          params.ctaHref.startsWith("http") ? params.ctaHref : `${siteUrl}${params.ctaHref}`
        )}" style="display:inline-block;background:#762F38;color:#F8F5EF;text-decoration:none;padding:12px 24px;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;font-weight:600;">${escapeHtml(
          params.ctaLabel
        )}</a></div>`
      : "";

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px 12px;background:#F8F5EF;color:#26231F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DED5C7;">
    <div style="padding:24px 28px;border-bottom:1px solid #DED5C7;text-align:center;background:#EFE8DB;">
      <p style="margin:0;font-size:20px;letter-spacing:0.18em;font-weight:600;color:#26231F;">VIRSA GHAR</p>
      <p style="margin:4px 0 0;font-size:12px;color:#762F38;">ਵਿਰਸਾ ਘਰ · A Legacy in Every Step</p>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#762F38;font-weight:600;">${escapeHtml(
        params.eyebrow
      )}</p>
      <h1 style="margin:0 0 16px;font-size:22px;font-weight:600;color:#26231F;line-height:1.3;">${escapeHtml(
        params.heading
      )}</h1>
      <p style="margin:0;font-size:14px;line-height:1.65;color:#26231F;">${safeBody}</p>
      ${ctaBlock}
    </div>
    <div style="padding:18px 28px;border-top:1px solid #DED5C7;background:#F8F5EF;font-size:12px;color:#6B655D;line-height:1.5;">
      Need assistance? Reply to this email or write to <a href="mailto:care@virsaghar.shop" style="color:#762F38;">care@virsaghar.shop</a>.<br/>
      VIRSA GHAR · Bareta, Mansa, Punjab, India
    </div>
  </div>
</body>
</html>`;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  from?: string;
  replyTo?: string;
}): Promise<{ ok: boolean; status: string; detail: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom =
    params.from?.trim() || process.env.EMAIL_FROM || "Virsa Ghar <orders@virsaghar.shop>";
  const recipient = params.to.trim();

  if (!resendKey) {
    return {
      ok: false,
      status: "pending_provider_config",
      detail: "Set RESEND_API_KEY to dispatch live transactional emails.",
    };
  }

  // Never dispatch live external emails to RFC-2606 example/test domains
  if (/@example\.(com|org|net)$/i.test(recipient)) {
    return {
      ok: true,
      status: "skipped_test_domain",
      detail: "Skipped external Resend delivery for example test address.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [recipient],
        subject: params.subject,
        text: params.text,
        ...(params.html ? { html: params.html } : {}),
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });

    const detail = res.ok ? "Dispatched via Resend" : await res.text();
    return {
      ok: res.ok,
      status: res.ok ? "sent" : `failed_${res.status}`,
      detail,
    };
  } catch (e) {
    return {
      ok: false,
      status: "error",
      detail: e instanceof Error ? e.message : "Email dispatch error",
    };
  }
}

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

  const html = buildBrandEmailHtml({
    eyebrow: `Order ${params.orderNumber}`,
    heading: params.subject.replace(/^VIRSA GHAR — /i, ""),
    bodyText: params.message,
    ctaLabel: "Track Your Order",
    ctaHref: `/track-order`,
  });

  const emailResult = await sendTransactionalEmail({
    to: params.email,
    subject: params.subject,
    text: params.message,
    html,
    replyTo: "care@virsaghar.shop",
  });

  await db.execute(
    `INSERT INTO notification_logs (id, order_id, channel, recipient, event_type, status, detail)
     VALUES (?, ?, 'email', ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      params.orderId,
      params.email,
      params.eventType,
      emailResult.status,
      emailResult.detail,
    ]
  );

  // WhatsApp Business Cloud API (optional)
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

export async function dispatchContactConfirmation(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
  orderNumber?: string | null;
}): Promise<void> {
  const html = buildBrandEmailHtml({
    eyebrow: "Customer Care",
    heading: "We have received your message",
    bodyText: `Sat Sri Akal ${params.name},\n\nThank you for reaching out to VIRSA GHAR regarding "${params.subject}". Our support team will review your note and get back to you shortly.\n\nYour message:\n"${params.message}"`,
    ctaLabel: "Visit VIRSA GHAR",
    ctaHref: "/shop",
  });

  await sendTransactionalEmail({
    to: params.email,
    subject: `VIRSA GHAR — We received your enquiry (${params.subject})`,
    text: `Sat Sri Akal ${params.name}, thank you for contacting VIRSA GHAR regarding "${params.subject}". Our support team has received your enquiry and will respond shortly.`,
    html,
    replyTo: "care@virsaghar.shop",
  });
}

export async function dispatchNewsletterWelcome(email: string): Promise<void> {
  const html = buildBrandEmailHtml({
    eyebrow: "Welcome to Our Virsa",
    heading: "Thank you for joining VIRSA GHAR",
    bodyText:
      "You are now subscribed to receive early access to Phulkari, Bridal, and Festive jutti collections along with stories rooted in Bareta, Punjab.",
    ctaLabel: "Explore Collection",
    ctaHref: "/shop",
  });

  await sendTransactionalEmail({
    to: email,
    subject: "Welcome to VIRSA GHAR (ਵਿਰਸਾ ਘਰ) — A Legacy in Every Step",
    text: "Welcome to VIRSA GHAR! You are subscribed to new jutti drops, heritage edits, and stories from Punjab.",
    html,
    replyTo: "care@virsaghar.shop",
  });
}
