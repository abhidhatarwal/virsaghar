import { NextResponse } from "next/server";
import { getYoupiConfigStatus } from "@/lib/integrations/youpi";
import { getSiteSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getSiteSettings();
  const youpi = getYoupiConfigStatus(settings);

  return NextResponse.json({
    youpiConfigured: youpi.configured,
    youpiProvider: youpi.provider,
    youpiMode: youpi.mode,
    codEnabled: settings.cod_enabled,
  });
}
