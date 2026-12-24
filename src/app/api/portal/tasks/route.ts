import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { ensurePortalSchema, listStaffTasks, logStaffActivity } from "@/lib/portal";
import { DEPARTMENT_CONFIG } from "@/lib/departments";
import type { DepartmentKey } from "@/lib/types";

export async function GET() {
  try {
    await requireStaff();
    const tasks = await listStaffTasks();
    return NextResponse.json({ tasks });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireStaff();
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      department?: DepartmentKey;
      assigned_to_email?: string;
      priority?: "low" | "normal" | "high";
      due_date?: string;
    };

    const title = (body.title || "").trim();
    const department =
      body.department && body.department in DEPARTMENT_CONFIG
        ? body.department
        : user.department || "executive";

    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }

    const db = await ensurePortalSchema();
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const priority =
      body.priority === "low" || body.priority === "high" ? body.priority : "normal";

    await db.execute(
      `INSERT INTO staff_tasks (
        id, title, description, department, assigned_to_email, created_by_email,
        priority, status, due_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
      [
        id,
        title.slice(0, 140),
        (body.description || "").trim().slice(0, 600),
        department,
        (body.assigned_to_email || DEPARTMENT_CONFIG[department].email)
          .trim()
          .toLowerCase(),
        user.email,
        priority,
        (body.due_date || "").trim().slice(0, 20),
        nowIso,
        nowIso,
      ]
    );

    await logStaffActivity({
      actorEmail: user.email,
      actorName: user.full_name,
      department: user.department || "executive",
      action: "Created Team Task",
      target: DEPARTMENT_CONFIG[department].shortName,
      details: title,
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireStaff();
    const body = (await req.json()) as {
      id?: string;
      status?: "open" | "in_progress" | "done";
    };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status are required" }, { status: 400 });
    }
    const db = await ensurePortalSchema();
    await db.execute(
      "UPDATE staff_tasks SET status = ?, updated_at = ? WHERE id = ?",
      [body.status, new Date().toISOString(), body.id]
    );
    await logStaffActivity({
      actorEmail: user.email,
      actorName: user.full_name,
      department: user.department || "executive",
      action: `Task Marked ${body.status}`,
      target: body.id.slice(0, 8),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireStaff();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const db = await ensurePortalSchema();
    await db.execute("DELETE FROM staff_tasks WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
