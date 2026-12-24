import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { listStaffActivityLogs } from "@/lib/portal";

export async function GET() {
  try {
    await requireStaff();
    const logs = await listStaffActivityLogs(80);
    return NextResponse.json({ logs });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
