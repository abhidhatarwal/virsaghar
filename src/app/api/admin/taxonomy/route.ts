import { NextResponse } from "next/server";
import { requireCapability, requireStaff } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb } from "@/lib/db";
import { getCategories, getCollections } from "@/lib/catalog";

export async function GET() {
  try {
    await requireStaff();
    const [categories, collections] = await Promise.all([
      getCategories(),
      getCollections(),
    ]);
    return NextResponse.json({ categories, collections });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireCapability("website");
    const body = (await req.json()) as {
      categories?: {
        id: string;
        name: string;
        description: string;
        image_url: string;
      }[];
      collections?: {
        id: string;
        name: string;
        subtitle: string;
        description: string;
        image_url: string;
      }[];
    };

    const db = await getDb();

    if (Array.isArray(body.categories)) {
      for (const c of body.categories) {
        if (!c.id) continue;
        await db.execute(
          `UPDATE categories
           SET name = ?, description = ?, image_url = ?
           WHERE id = ?`,
          [c.name.trim(), c.description.trim(), c.image_url.trim(), c.id]
        );
      }
    }

    if (Array.isArray(body.collections)) {
      for (const col of body.collections) {
        if (!col.id) continue;
        await db.execute(
          `UPDATE collections
           SET name = ?, subtitle = ?, description = ?, image_url = ?
           WHERE id = ?`,
          [
            col.name.trim(),
            col.subtitle.trim(),
            col.description.trim(),
            col.image_url.trim(),
            col.id,
          ]
        );
      }
    }

    const [categories, collections] = await Promise.all([
      getCategories(),
      getCollections(),
    ]);
    return NextResponse.json({ categories, collections });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
