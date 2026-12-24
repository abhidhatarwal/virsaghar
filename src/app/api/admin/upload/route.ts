import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";

const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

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

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const bytes = await file.arrayBuffer();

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
        const errText = await uploadRes.text();
        return NextResponse.json(
          { error: `Supabase Storage upload failed: ${errText}` },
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

    fs.writeFileSync(path.join(uploadDir, filename), Buffer.from(bytes));
    return NextResponse.json({ url: `/uploads/${filename}` }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
