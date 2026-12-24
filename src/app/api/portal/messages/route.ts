import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { ensurePortalSchema, listTeamMessages, logStaffActivity } from "@/lib/portal";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  try {
    await requireStaff();
    await ensureSeeded();
    const { searchParams } = new URL(req.url);
    const channel = searchParams.get("channel") || undefined;
    const messages = await listTeamMessages(channel);
    return NextResponse.json({ messages });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireStaff();
    const body = (await req.json()) as {
      channel?: string;
      recipient_email?: string;
      subject?: string;
      body?: string;
      priority?: "normal" | "urgent" | "handoff";
    };

    const msgBody = (body.body || "").trim();
    if (!msgBody || msgBody.length > 2500) {
      return NextResponse.json(
        { error: "Message body is required (max 2500 chars)." },
        { status: 400 }
      );
    }

    const channel = (body.channel || "all-team").trim().slice(0, 80);
    const priority =
      body.priority === "urgent" || body.priority === "handoff" ? body.priority : "normal";

    const db = await ensurePortalSchema();
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await db.execute(
      `INSERT INTO team_messages (
        id, channel, sender_user_id, sender_name, sender_email, sender_department,
        recipient_email, subject, body, priority, is_pinned, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        id,
        channel,
        user.id,
        user.full_name,
        user.email,
        user.department || "executive",
        (body.recipient_email || "").trim().toLowerCase().slice(0, 120),
        (body.subject || "").trim().slice(0, 140),
        msgBody,
        priority,
        nowIso,
      ]
    );

    await logStaffActivity({
      actorEmail: user.email,
      actorName: user.full_name,
      department: user.department || "executive",
      action: `Posted Team Message (#${channel})`,
      target: body.subject?.trim() || priority,
      details: msgBody.slice(0, 120),
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireStaff();
    const body = (await req.json()) as { id?: string; is_pinned?: boolean };
    if (!body.id) {
      return NextResponse.json({ error: "Message id required" }, { status: 400 });
    }
    const db = await ensurePortalSchema();
    await db.execute("UPDATE team_messages SET is_pinned = ? WHERE id = ?", [
      body.is_pinned ? 1 : 0,
      body.id,
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireStaff();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const db = await ensurePortalSchema();
    const msg = await db.queryOne<{ sender_user_id: string }>(
      "SELECT sender_user_id FROM team_messages WHERE id = ?",
      [id]
    );
    if (!msg) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (user.role !== "admin" && msg.sender_user_id !== user.id) {
      return NextResponse.json({ error: "Cannot delete another member's message" }, { status: 403 });
    }
    await db.execute("DELETE FROM team_messages WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
