import { NextResponse } from "next/server";

export function adminErrorResponse(err: unknown) {
  const msg = err instanceof Error ? err.message : "Server error";
  if (msg === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (msg === "FORBIDDEN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const safeError =
    process.env.NODE_ENV === "production" ? "Internal server error" : msg;
  return NextResponse.json({ error: safeError }, { status: 500 });
}
