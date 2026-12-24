import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getSiteSettings, updateSiteSettings } from "@/lib/settings";
import { logStaffActivity } from "@/lib/portal";
import type { SiteSettings } from "@/lib/types";

export async function GET() {
  try {
    await requireStaff();
    return NextResponse.json({ settings: await getSiteSettings() });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    const actor = await requireStaff();
    const canEdit =
      actor.role === "admin" ||
      actor.capabilities?.includes("website") ||
      actor.capabilities?.includes("settings");
    if (!canEdit) {
      return NextResponse.json({ error: "Settings access required" }, { status: 403 });
    }
    const body = (await req.json()) as Partial<SiteSettings>;
    const updated = await updateSiteSettings(body);
    await logStaffActivity({
      actorEmail: actor.email,
      actorName: actor.full_name,
      department: actor.department || "executive",
      action: "Updated Store / Website Settings",
      target: "site_settings",
    });
    return NextResponse.json({ settings: updated });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
