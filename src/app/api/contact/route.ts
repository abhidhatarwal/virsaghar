import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { dispatchContactConfirmation } from "@/lib/integrations/notifications";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    orderNumber?: string;
    subject?: string;
    message?: string;
  };

  const name = (body.name || "").trim();
  const email = (body.email || "").trim();
  const phone = (body.phone || "").trim();
  const subject = (body.subject || "").trim();
  const message = (body.message || "").trim();

  if (!name || !email.includes("@") || !phone || !subject || message.length < 5) {
    return NextResponse.json(
      { error: "Please fill in your name, email, mobile number, subject, and message." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO contact_enquiries (id, name, email, phone, order_number, subject, message, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`,
    [id, name, email, phone, body.orderNumber?.trim() || null, subject, message]
  );

  void dispatchContactConfirmation({
    name,
    email,
    subject,
    message,
    orderNumber: body.orderNumber?.trim() || null,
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
