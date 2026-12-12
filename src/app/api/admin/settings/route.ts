import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getSiteSettings, updateSiteSettings } from "@/lib/settings";
import type { SiteSettings } from "@/lib/types";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ settings: await getSiteSettings() });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as Partial<SiteSettings>;
    const updated = await updateSiteSettings(body);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
