import { NextRequest, NextResponse } from "next/server";
import { recordAnalyticsEvents, type IncomingAnalyticsEvent } from "@/lib/analytics";

function inferDeviceFromUA(ua: string): "mobile" | "tablet" | "desktop" {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(lower)) return "tablet";
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(lower)) return "mobile";
  return "desktop";
}

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text();
    if (!rawText || rawText.length > 64_000) {
      return NextResponse.json({ ok: false, error: "Invalid payload size." }, { status: 400 });
    }

    const body = JSON.parse(rawText) as {
      events?: IncomingAnalyticsEvent[];
      event?: IncomingAnalyticsEvent;
    };

    const list: IncomingAnalyticsEvent[] = Array.isArray(body.events)
      ? body.events
      : body.event
      ? [body.event]
      : [];

    if (list.length === 0) {
      return NextResponse.json({ ok: true, recorded: 0 });
    }

    const ua = req.headers.get("user-agent") || "";
    const recorded = await recordAnalyticsEvents(list, inferDeviceFromUA(ua));
    return NextResponse.json({ ok: true, recorded });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to record analytics." }, { status: 400 });
  }
}
