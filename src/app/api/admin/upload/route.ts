import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function isValidImageSignature(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === ".jpg" || ext === ".jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === ".png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === ".webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (ext === ".avif") {
    const ftyp = buf.subarray(4, 12).toString("ascii");
    return ftyp === "ftypavif" || ftyp === "ftypavis";
  }
  return false;
}

export async function POST(req: Request) {
  try {
    const actor = await requireStaff();
    const canUpload =
      actor.role === "admin" ||
      actor.capabilities?.includes("website") ||
      actor.capabilities?.includes("products");
    if (!canUpload) {
      return NextResponse.json({ error: "Upload access denied." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`upload:${actor.id}:${ip}`, 40, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Upload rate limit reached. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required." }, { status: 400 });
    }

    const ext = path.extname(file.name || ".jpg").toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be under 5 MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buf = Buffer.from(bytes);
    if (!isValidImageSignature(buf, ext)) {
      return NextResponse.json(
        { error: "Invalid image file content or mismatched extension." },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

    // Use Supabase Storage (virsa-media bucket) when configured (required for Vercel)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "virsa-media";

    if (supabaseUrl && serviceKey) {
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${bucket}/products/${filename}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            apikey: serviceKey,
            "Content-Type": file.type || "image/jpeg",
            "x-upsert": "true",
          },
          body: bytes,
        }
      );

      if (!uploadRes.ok) {
        return NextResponse.json(
          { error: "Cloud storage upload failed. Please try again." },
          { status: 502 }
        );
      }

      return NextResponse.json(
        { url: `${supabaseUrl}/storage/v1/object/public/${bucket}/products/${filename}` },
        { status: 201 }
      );
    }

    // Local filesystem fallback when running locally without Supabase
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    fs.writeFileSync(path.join(uploadDir, filename), buf);
    return NextResponse.json({ url: `/uploads/${filename}` }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
