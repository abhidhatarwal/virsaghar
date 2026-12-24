import { NextRequest, NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getSiteAnalyticsReport } from "@/lib/analytics";

export async function GET(req: NextRequest) {
  try {
    await requireCapability("analytics");
    const { searchParams } = new URL(req.url);
    const daysParam = Number(searchParams.get("days") || "30");
    const days = [7, 30, 90, 365].includes(daysParam) ? daysParam : 30;

    const report = await getSiteAnalyticsReport(days);
    return NextResponse.json(report);
  } catch (err) {
    return adminErrorResponse(err);
  }
}
