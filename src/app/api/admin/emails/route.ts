import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { DEPARTMENT_LIST } from "@/lib/departments";
import { sendTransactionalEmail } from "@/lib/integrations/notifications";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeEmail } from "@/lib/sanitize";
import {
  ensurePortalSchema,
  listSentEmails,
  listStaffProfiles,
  logStaffActivity,
} from "@/lib/portal";
import type { StaffProfile } from "@/lib/types";

type StaffActor = Awaited<ReturnType<typeof requireStaff>>;

interface SenderOption {
  email: string;
  label: string;
  displayName: string;
  group: "Your Personal Email" | "Department Emails" | "Common Emails" | "Team Members";
}

const COMMON_MAILBOXES: Array<{ email: string; displayName: string; label: string }> = [
  {
    email: "orders@virsaghar.shop",
    displayName: "VIRSA GHAR Orders",
    label: "orders@virsaghar.shop — Orders",
  },
  {
    email: "order@virsaghar.shop",
    displayName: "VIRSA GHAR Order Desk",
    label: "order@virsaghar.shop — Order Desk",
  },
  {
    email: "care@virsaghar.shop",
    displayName: "VIRSA GHAR Care",
    label: "care@virsaghar.shop — Customer Care",
  },
  {
    email: "info@virsaghar.shop",
    displayName: "VIRSA GHAR Info",
    label: "info@virsaghar.shop — General Info",
  },
  {
    email: "support@virsaghar.shop",
    displayName: "VIRSA GHAR Support",
    label: "support@virsaghar.shop — Support",
  },
];

function buildSenderOptions(user: StaffActor, staff: StaffProfile[]): SenderOption[] {
  const options: SenderOption[] = [];
  const seen = new Set<string>();

  const pushUnique = (opt: SenderOption) => {
    const key = opt.email.toLowerCase();
    if (!key.endsWith("@virsaghar.shop") || seen.has(key)) return;
    seen.add(key);
    options.push(opt);
  };

  // 1. Logged-in person's own @virsaghar.shop email
  pushUnique({
    email: user.email,
    displayName: `${user.full_name} · VIRSA GHAR`,
    label: `${user.email} — ${user.full_name} (${user.job_title || "Your Email"})`,
    group: "Your Personal Email",
  });

  // 2. Each department's official mailbox
  for (const dept of DEPARTMENT_LIST) {
    pushUnique({
      email: dept.email,
      displayName: `VIRSA GHAR · ${dept.shortName}`,
      label: `${dept.email} — ${dept.name}`,
      group: "Department Emails",
    });
  }

  // 3. Common store mailboxes (order, care, info, etc.)
  for (const box of COMMON_MAILBOXES) {
    pushUnique({
      email: box.email,
      displayName: box.displayName,
      label: box.label,
      group: "Common Emails",
    });
  }

  // 4. Personal emails of active team members (@virsaghar.shop) for executive dispatch
  if (user.role === "admin") {
    for (const member of staff) {
      if (!member.is_active) continue;
      pushUnique({
        email: member.email,
        displayName: `${member.full_name} · VIRSA GHAR`,
        label: `${member.email} — ${member.full_name} (${member.job_title})`,
        group: "Team Members",
      });
    }
  }

  return options;
}

export async function GET() {
  try {
    const user = await requireStaff();
    const [emails, staff] = await Promise.all([listSentEmails(80), listStaffProfiles()]);

    // Provide safe customer contact suggestions to staff who already handle customers/orders
    let customerRecipients: { name: string; email: string }[] = [];
    const caps = user.capabilities || [];
    if (
      user.role === "admin" ||
      caps.includes("customers") ||
      caps.includes("orders_read")
    ) {
      const db = await ensurePortalSchema();
      const rows = await db.queryAll<{ full_name: string; email: string }>(
        `SELECT full_name, email FROM users
         WHERE role = 'customer' AND id NOT IN (SELECT user_id FROM staff_profiles)
         ORDER BY created_at DESC LIMIT 60`
      );
      customerRecipients = rows.map((r) => ({
        name: String(r.full_name),
        email: String(r.email),
      }));
    }

    const senderOptions = buildSenderOptions(user, staff);

    return NextResponse.json({
      emails,
      senderOptions,
      defaultSenderEmail: senderOptions[0]?.email || "orders@virsaghar.shop",
      teamRecipients: staff.map((s) => ({
        name: s.full_name,
        email: s.email,
        title: s.job_title,
      })),
      customerRecipients,
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireStaff();
    const ip = getClientIp(req);
    const limit = checkRateLimit(`admin-email:${user.id}:${ip}`, 30, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Email dispatch rate limit reached. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as {
      fromEmail?: string;
      to?: string;
      subject?: string;
      message?: string;
      recipientType?: "customer" | "team" | "custom";
      replyTo?: string;
    };

    const to = sanitizeEmail(body.to);
    const subject = (body.subject || "").trim().slice(0, 200);
    const message = (body.message || "").trim().slice(0, 5000);

    if (!to || !subject || !message) {
      return NextResponse.json(
        { error: "Valid recipient email, subject, and message are required." },
        { status: 400 }
      );
    }

    const staff = await listStaffProfiles();
    const senderOptions = buildSenderOptions(user, staff);
    const requestedFrom = (body.fromEmail || "").trim().toLowerCase();
    const chosenSender =
      senderOptions.find((o) => o.email.toLowerCase() === requestedFrom) ||
      senderOptions[0] || {
        email: "orders@virsaghar.shop",
        displayName: "VIRSA GHAR",
      };

    const fromHeader = `${chosenSender.displayName} <${chosenSender.email}>`;

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.virsaghar.shop").replace(
      /\/$/,
      ""
    );
    const escapedText = message
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>");
    const safeSubject = subject
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px 12px;background:#F8F5EF;color:#26231F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DED5C7;">
    <div style="padding:22px 28px;border-bottom:1px solid #DED5C7;text-align:center;background:#EFE8DB;">
      <p style="margin:0;font-size:20px;letter-spacing:0.18em;font-weight:600;color:#26231F;">VIRSA GHAR</p>
      <p style="margin:4px 0 0;font-size:12px;color:#762F38;">ਵਿਰਸਾ ਘਰ · Bareta, Punjab</p>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 14px;font-size:20px;font-weight:600;color:#26231F;">${safeSubject}</h1>
      <p style="margin:0;font-size:14px;line-height:1.65;color:#26231F;">${escapedText}</p>
      <p style="margin:24px 0 0;font-size:12px;color:#6B655D;">Sent by ${user.full_name} (${user.job_title || "VIRSA GHAR"})</p>
    </div>
    <div style="padding:16px 28px;border-top:1px solid #DED5C7;background:#F8F5EF;font-size:12px;color:#6B655D;">
      <a href="${siteUrl}" style="color:#762F38;text-decoration:none;">www.virsaghar.shop</a> · ${chosenSender.email}
    </div>
  </div>
</body>
</html>`;

    const result = await sendTransactionalEmail({
      from: fromHeader,
      to,
      subject,
      text: `${message}\n\n— ${user.full_name} (${user.job_title || "VIRSA GHAR"})\nReply to: ${chosenSender.email}`,
      html,
      replyTo: body.replyTo?.trim() || chosenSender.email,
    });

    const db = await ensurePortalSchema();
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await db.execute(
      `INSERT INTO sent_emails (
        id, sender_user_id, sender_name, sender_email, recipient_email,
        recipient_type, subject, body, status, detail, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user.id,
        user.full_name,
        chosenSender.email,
        to,
        body.recipientType || "custom",
        subject.slice(0, 200),
        message.slice(0, 5000),
        result.status,
        result.detail.slice(0, 500),
        nowIso,
      ]
    );

    await logStaffActivity({
      actorEmail: user.email,
      actorName: user.full_name,
      department: user.department || "executive",
      action: `Sent Email (${result.status})`,
      target: to,
      details: `From ${chosenSender.email} · ${subject.slice(0, 100)}`,
    });

    return NextResponse.json(
      {
        ok: result.ok,
        id,
        fromEmail: chosenSender.email,
        status: result.status,
        detail: result.detail,
      },
      { status: result.ok ? 201 : 202 }
    );
  } catch (err) {
    return adminErrorResponse(err);
  }
}
