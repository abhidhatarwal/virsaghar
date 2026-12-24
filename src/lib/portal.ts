import crypto from "node:crypto";
import { getDb, type DbClient } from "./db";
import type {
  DepartmentKey,
  StaffActivityLog,
  StaffCapability,
  StaffProfile,
  StaffTask,
  TeamMessage,
  UserRole,
} from "./types";

let portalSchemaPromise: Promise<void> | null = null;

export async function ensurePortalSchema(db?: DbClient): Promise<DbClient> {
  const client = db ?? (await getDb());
  if (!portalSchemaPromise) {
    portalSchemaPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS staff_profiles (
          user_id TEXT PRIMARY KEY,
          department TEXT NOT NULL,
          job_title TEXT NOT NULL,
          reports_to_email TEXT NOT NULL DEFAULT '',
          custom_permissions_json TEXT NOT NULL DEFAULT '[]',
          notes TEXT NOT NULL DEFAULT '',
          is_active INTEGER NOT NULL DEFAULT 1,
          last_seen_at TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);

      await client.execute(`
        CREATE TABLE IF NOT EXISTS team_messages (
          id TEXT PRIMARY KEY,
          channel TEXT NOT NULL,
          sender_user_id TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          sender_email TEXT NOT NULL,
          sender_department TEXT NOT NULL,
          recipient_email TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL DEFAULT '',
          body TEXT NOT NULL,
          priority TEXT NOT NULL DEFAULT 'normal',
          is_pinned INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        )
      `);
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_team_messages_channel ON team_messages(channel, created_at)`
      );

      await client.execute(`
        CREATE TABLE IF NOT EXISTS staff_tasks (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          department TEXT NOT NULL,
          assigned_to_email TEXT NOT NULL DEFAULT '',
          created_by_email TEXT NOT NULL,
          priority TEXT NOT NULL DEFAULT 'normal',
          status TEXT NOT NULL DEFAULT 'open',
          due_date TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);

      await client.execute(`
        CREATE TABLE IF NOT EXISTS staff_activity_logs (
          id TEXT PRIMARY KEY,
          actor_email TEXT NOT NULL,
          actor_name TEXT NOT NULL,
          department TEXT NOT NULL,
          action TEXT NOT NULL,
          target TEXT NOT NULL DEFAULT '',
          details TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        )
      `);
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_staff_logs_created ON staff_activity_logs(created_at)`
      );

      await client.execute(`
        CREATE TABLE IF NOT EXISTS sent_emails (
          id TEXT PRIMARY KEY,
          sender_user_id TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          sender_email TEXT NOT NULL,
          recipient_email TEXT NOT NULL,
          recipient_type TEXT NOT NULL DEFAULT 'custom',
          subject TEXT NOT NULL,
          body TEXT NOT NULL,
          status TEXT NOT NULL,
          detail TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        )
      `);
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_sent_emails_created ON sent_emails(created_at)`
      );
    })().catch((err) => {
      portalSchemaPromise = null;
      throw err;
    });
  }
  await portalSchemaPromise;
  return client;
}

export async function logStaffActivity(input: {
  actorEmail: string;
  actorName: string;
  department: string;
  action: string;
  target?: string;
  details?: string;
}): Promise<void> {
  try {
    const db = await ensurePortalSchema();
    await db.execute(
      `INSERT INTO staff_activity_logs (id, actor_email, actor_name, department, action, target, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        input.actorEmail,
        input.actorName,
        input.department,
        input.action,
        (input.target || "").slice(0, 120),
        (input.details || "").slice(0, 400),
        new Date().toISOString(),
      ]
    );
  } catch {
    // Audit logging should never crash primary mutation
  }
}

export async function touchStaffPresence(userId: string): Promise<void> {
  try {
    const db = await ensurePortalSchema();
    await db.execute(
      `UPDATE staff_profiles SET last_seen_at = ? WHERE user_id = ?`,
      [new Date().toISOString(), userId]
    );
  } catch {
    // ignore
  }
}

export async function listStaffProfiles(): Promise<StaffProfile[]> {
  const db = await ensurePortalSchema();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT sp.user_id, u.email, u.full_name, u.role, sp.department, sp.job_title,
            sp.reports_to_email, sp.custom_permissions_json, sp.notes,
            sp.is_active as sp_active, u.is_active as u_active,
            sp.last_seen_at, sp.created_at
     FROM staff_profiles sp
     JOIN users u ON u.id = sp.user_id
     ORDER BY
       CASE sp.department
         WHEN 'executive' THEN 1
         WHEN 'brand_marketing' THEN 2
         WHEN 'tech_support' THEN 3
         WHEN 'inventory_dispatch' THEN 4
         WHEN 'finance_accounts' THEN 5
         ELSE 6
       END,
       u.full_name ASC`
  );

  return rows.map((r) => {
    let customPermissions: StaffCapability[] = [];
    try {
      const parsed = JSON.parse(String(r.custom_permissions_json || "[]"));
      if (Array.isArray(parsed)) customPermissions = parsed as StaffCapability[];
    } catch {
      customPermissions = [];
    }
    return {
      user_id: String(r.user_id),
      email: String(r.email),
      full_name: String(r.full_name),
      role: String(r.role) as UserRole,
      department: String(r.department) as DepartmentKey,
      job_title: String(r.job_title),
      reports_to_email: String(r.reports_to_email || ""),
      custom_permissions: customPermissions,
      notes: String(r.notes || ""),
      is_active: Boolean(Number(r.sp_active ?? 1)) && Boolean(r.u_active),
      last_seen_at: String(r.last_seen_at || ""),
      created_at: String(r.created_at),
    };
  });
}

export async function listTeamMessages(channel?: string): Promise<TeamMessage[]> {
  const db = await ensurePortalSchema();
  const rows = channel
    ? await db.queryAll<Record<string, unknown>>(
        `SELECT * FROM team_messages WHERE channel = ? ORDER BY created_at DESC LIMIT 120`,
        [channel]
      )
    : await db.queryAll<Record<string, unknown>>(
        `SELECT * FROM team_messages ORDER BY created_at DESC LIMIT 150`
      );

  return rows.map((r) => ({
    id: String(r.id),
    channel: String(r.channel),
    sender_user_id: String(r.sender_user_id),
    sender_name: String(r.sender_name),
    sender_email: String(r.sender_email),
    sender_department: String(r.sender_department) as DepartmentKey,
    recipient_email: String(r.recipient_email || ""),
    subject: String(r.subject || ""),
    body: String(r.body),
    priority: (String(r.priority || "normal") as "normal" | "urgent" | "handoff"),
    is_pinned: Boolean(Number(r.is_pinned || 0)),
    created_at: String(r.created_at),
  }));
}

export async function listStaffTasks(): Promise<StaffTask[]> {
  const db = await ensurePortalSchema();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM staff_tasks ORDER BY
      CASE status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
      created_at DESC
     LIMIT 100`
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    description: String(r.description || ""),
    department: String(r.department) as DepartmentKey,
    assigned_to_email: String(r.assigned_to_email || ""),
    created_by_email: String(r.created_by_email),
    priority: String(r.priority || "normal") as "low" | "normal" | "high",
    status: String(r.status || "open") as "open" | "in_progress" | "done",
    due_date: String(r.due_date || ""),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export async function listStaffActivityLogs(limit = 60): Promise<StaffActivityLog[]> {
  const db = await ensurePortalSchema();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM staff_activity_logs ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({
    id: String(r.id),
    actor_email: String(r.actor_email),
    actor_name: String(r.actor_name),
    department: String(r.department),
    action: String(r.action),
    target: String(r.target || ""),
    details: String(r.details || ""),
    created_at: String(r.created_at),
  }));
}

export interface SentEmailRecord {
  id: string;
  sender_name: string;
  sender_email: string;
  recipient_email: string;
  recipient_type: string;
  subject: string;
  body: string;
  status: string;
  detail: string;
  created_at: string;
}

export async function listSentEmails(limit = 60): Promise<SentEmailRecord[]> {
  const db = await ensurePortalSchema();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM sent_emails ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({
    id: String(r.id),
    sender_name: String(r.sender_name),
    sender_email: String(r.sender_email),
    recipient_email: String(r.recipient_email),
    recipient_type: String(r.recipient_type || "custom"),
    subject: String(r.subject),
    body: String(r.body),
    status: String(r.status),
    detail: String(r.detail || ""),
    created_at: String(r.created_at),
  }));
}
