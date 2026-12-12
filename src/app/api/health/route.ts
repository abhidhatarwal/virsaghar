import { NextResponse } from "next/server";
import { getDb, isPostgresMode } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getRazorpayConfigStatus } from "@/lib/integrations/razorpay";
import { getShiprocketConfigStatus } from "@/lib/integrations/shiprocket";

export async function GET() {
  await ensureSeeded();
  const db = await getDb();
  const row = await db.queryOne<{ cnt: number | string }>(
    "SELECT COUNT(*) as cnt FROM products"
  );

  return NextResponse.json({
    ok: true,
    brand: "VIRSA GHAR",
    database: "connected",
    driver: isPostgresMode() ? "postgresql" : "sqlite",
    products: Number(row?.cnt ?? 0),
    integrations: {
      razorpay: getRazorpayConfigStatus(),
      shiprocket: getShiprocketConfigStatus(),
      resendEmail: Boolean(process.env.RESEND_API_KEY),
      whatsappApi: Boolean(
        process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ),
      supabaseStorage: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
    },
  });
}
