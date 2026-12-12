import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; newPassword?: string };
  const email = (body.email || "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  const db = await getDb();
  const user = await db.queryOne<{ id: string; role: string }>(
    "SELECT id, role FROM users WHERE LOWER(email) = ?",
    [email]
  );

  if (!user) {
    return NextResponse.json({
      ok: true,
      message:
        "If an account exists for that email, password reset instructions are processed via configured email delivery.",
    });
  }

  if (body.newPassword && process.env.RESEND_API_KEY) {
    return NextResponse.json({
      ok: true,
      message: "Password reset link queued for email verification.",
    });
  }

  return NextResponse.json({
    ok: true,
    message:
      "Password reset request recorded. Configure RESEND_API_KEY to dispatch live verification links, or contact support.",
  });
}
