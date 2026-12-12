import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getRazorpayConfigStatus } from "@/lib/integrations/razorpay";
import { getShiprocketConfigStatus } from "@/lib/integrations/shiprocket";

export async function GET() {
  ensureSeeded();
  const db = getDb();
  const productCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number }
  ).cnt;

  return NextResponse.json({
    ok: true,
    brand: "VIRSA GHAR",
    database: "connected",
    products: productCount,
    integrations: {
      razorpay: getRazorpayConfigStatus(),
      shiprocket: getShiprocketConfigStatus(),
      resendEmail: Boolean(process.env.RESEND_API_KEY),
      whatsappApi: Boolean(
        process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ),
    },
  });
}
