import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { DepartmentKey, StaffCapability, User, UserRole } from "./types";
import { resolveCapabilities } from "./departments";
import { ensurePortalSchema, touchStaffPresence } from "./portal";

const SESSION_COOKIE_NAME = "virsa_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 } as const;
const MAX_PASSWORD_LENGTH = 128;

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (
    configured &&
    configured.length >= 16 &&
    configured !== "replace-with-32-byte-random-hex-secret-before-production"
  ) {
    return configured;
  }
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV === "production") {
    throw new Error("AUTH_SECRET must be configured with a strong secret in production.");
  }
  return "virsa-ghar-local-dev-secret-change-in-production";
}

export function hashPassword(password: string): string {
  if (!password || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error("Invalid password length");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, SCRYPT_OPTIONS).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || password.length > MAX_PASSWORD_LENGTH || !storedHash) {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!/^[0-9a-f]{32}$/i.test(salt) || !/^[0-9a-f]{128}$/i.test(keyHex)) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64, SCRYPT_OPTIONS);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface TokenPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

export function createSessionToken(userId: string, role: UserRole): string {
  const payload: TokenPayload = {
    uid: userId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  try {
    const [encoded, signature] = token.split(".");
    if (!encoded || !signature) return null;
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (!payload.uid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = await getDb();
  const row = await db.queryOne<Record<string, unknown>>(
    "SELECT id, email, phone, full_name, role, email_verified, is_active, created_at, updated_at FROM users WHERE id = ? AND is_active = TRUE",
    [payload.uid]
  );

  if (!row) return null;

  const role = row.role as UserRole;
  const emailLower = String(row.email).toLowerCase();
  let department: DepartmentKey | null = role === "admin" ? "executive" : null;
  let jobTitle =
    emailLower === "abhi@virsaghar.shop"
      ? "CEO"
      : emailLower === "bharat@virsaghar.shop"
        ? "COO"
        : role === "admin"
          ? "Co-Founder"
          : "";
  let reportsToEmail = "";
  let customPermissions: StaffCapability[] = [];

  try {
    await ensurePortalSchema(db);
    const sp = await db.queryOne<Record<string, unknown>>(
      "SELECT department, job_title, reports_to_email, custom_permissions_json, is_active FROM staff_profiles WHERE user_id = ?",
      [String(row.id)]
    );
    if (sp) {
      if (!Boolean(Number(sp.is_active ?? 1)) && role !== "admin") {
        return null;
      }
      department = String(sp.department) as DepartmentKey;
      jobTitle = String(sp.job_title || "");
      reportsToEmail = String(sp.reports_to_email || "");
      try {
        const parsed = JSON.parse(String(sp.custom_permissions_json || "[]"));
        if (Array.isArray(parsed)) customPermissions = parsed as StaffCapability[];
      } catch {
        customPermissions = [];
      }
      void touchStaffPresence(String(row.id));
    }
  } catch {
    // fallback safely if portal tables haven't initialized
  }

  return {
    id: String(row.id),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : null,
    full_name: String(row.full_name),
    role,
    department,
    job_title: jobTitle || undefined,
    reports_to_email: reportsToEmail || undefined,
    capabilities: resolveCapabilities(role, department, customPermissions),
    email_verified: Boolean(row.email_verified),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function setSessionCookie(userId: string, role: UserRole): Promise<void> {
  const token = createSessionToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requireStaff(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (user.role !== "admin" && !user.department) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requireCapability(capability: StaffCapability): Promise<User> {
  const user = await requireStaff();
  if (user.role === "admin") return user;
  if (!user.capabilities?.includes(capability)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
