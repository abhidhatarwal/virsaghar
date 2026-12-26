import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { dispatchContactConfirmation } from "@/lib/integrations/notifications";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  sanitizeEmail,
  sanitizeMultilineText,
  sanitizePhone,
  sanitizeText,
} from "@/lib/sanitize";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`contact:${ip}`, 8, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = (await req.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    orderNumber?: string;
    subject?: string;
    message?: string;
  };

  const name = sanitizeText(body.name, 100);
  const email = sanitizeEmail(body.email);
  const phone = sanitizePhone(body.phone, 20);
  const orderNumber = sanitizeText(body.orderNumber, 40);
  const subject = sanitizeText(body.subject, 160);
  const message = sanitizeMultilineText(body.message, 3000);

  if (!name || !email || !phone || !subject || message.length < 5) {
    return NextResponse.json(
      {
        error:
          "Please fill in your name, valid email, mobile number, subject, and message.",
      },
      { status: 400 }
    );
  }

  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO contact_enquiries (id, name, email, phone, order_number, subject, message, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`,
    [id, name, email, phone, orderNumber || null, subject, message]
  );

  void dispatchContactConfirmation({
    name,
    email,
    subject,
    message,
    orderNumber: orderNumber || null,
  });

  return NextResponse.json(
    {
      ok: true,
      id,
      message:
        "Thank you for reaching out to VIRSA GHAR. Our customer care team has received your enquiry.",
    },
    { status: 201 }
  );
}
