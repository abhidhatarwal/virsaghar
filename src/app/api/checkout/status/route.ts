import { NextResponse } from "next/server";
import { getYoupiConfigStatus } from "@/lib/integrations/youpi";
import { getSiteSettings } from "@/lib/settings";

export async function GET() {
  const [youpi, settings] = await Promise.all([
    Promise.resolve(getYoupiConfigStatus()),
    getSiteSettings(),
  ]);

  return NextResponse.json({
    youpiConfigured: youpi.configured,
    youpiMode: youpi.mode,
    codEnabled: settings.cod_enabled,
  });
}
