import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb, withTransaction } from "@/lib/db";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;

    const db = getDb();
    const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    withTransaction((tx) => {
      tx.prepare(
        `UPDATE products SET
          name = COALESCE(?, name),
          short_description = COALESCE(?, short_description),
          description = COALESCE(?, description),
          craftsmanship_details = COALESCE(?, craftsmanship_details),
          material_care = COALESCE(?, material_care),
          size_fit_notes = COALESCE(?, size_fit_notes),
          category_id = COALESCE(?, category_id),
          selling_price_inr = COALESCE(?, selling_price_inr),
          original_price_inr = ?,
          is_featured = COALESCE(?, is_featured),
          is_bestseller = COALESCE(?, is_bestseller),
          is_new_arrival = COALESCE(?, is_new_arrival),
          is_available = COALESCE(?, is_available),
          seo_title = COALESCE(?, seo_title),
          seo_description = COALESCE(?, seo_description),
          updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        body.name !== undefined ? String(body.name) : null,
        body.short_description !== undefined ? String(body.short_description) : null,
        body.description !== undefined ? String(body.description) : null,
        body.craftsmanship_details !== undefined ? String(body.craftsmanship_details) : null,
        body.material_care !== undefined ? String(body.material_care) : null,
        body.size_fit_notes !== undefined ? String(body.size_fit_notes) : null,
        body.category_id !== undefined ? (body.category_id ? String(body.category_id) : null) : null,
        body.selling_price_inr !== undefined ? Number(body.selling_price_inr) : null,
        body.original_price_inr !== undefined
          ? body.original_price_inr
            ? Number(body.original_price_inr)
            : null
          : (existing as Record<string, unknown>).original_price_inr as number | null,
        body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : null,
        body.is_bestseller !== undefined ? (body.is_bestseller ? 1 : 0) : null,
        body.is_new_arrival !== undefined ? (body.is_new_arrival ? 1 : 0) : null,
        body.is_available !== undefined ? (body.is_available ? 1 : 0) : null,
        body.seo_title !== undefined ? String(body.seo_title) : null,
        body.seo_description !== undefined ? String(body.seo_description) : null,
        id
      );

      if (Array.isArray(body.variants)) {
        for (const v of body.variants as {
          id?: string;
          colour_name?: string;
          colour_hex?: string;
          size?: string;
          stock_quantity?: number;
        }[]) {
          if (v.id) {
            tx.prepare(
              "UPDATE product_variants SET stock_quantity = ? WHERE id = ? AND product_id = ?"
            ).run(Math.max(0, Number(v.stock_quantity || 0)), v.id, id);
          } else if (v.colour_name && v.size) {
            const sku = `${String((existing as Record<string, unknown>).sku)}-${v.colour_name.slice(0, 3).toUpperCase()}-${v.size}`;
            tx.prepare(
              `INSERT INTO product_variants (id, product_id, colour_name, colour_hex, size, sku_variant, stock_quantity, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1)
               ON CONFLICT(product_id, colour_name, size) DO UPDATE SET stock_quantity = excluded.stock_quantity`
            ).run(
              crypto.randomUUID(),
              id,
              v.colour_name,
              v.colour_hex || "#762F38",
              v.size,
              sku,
              Math.max(0, Number(v.stock_quantity || 0))
            );
          }
        }
      }

      if (Array.isArray(body.images)) {
        tx.prepare("DELETE FROM product_images WHERE product_id = ?").run(id);
        (body.images as { url: string; alt_text?: string; view_type?: string }[]).forEach(
          (img, idx) => {
            tx.prepare(
              `INSERT INTO product_images (id, product_id, url, alt_text, view_type, sort_order)
               VALUES (?, ?, ?, ?, ?, ?)`
            ).run(
              crypto.randomUUID(),
              id,
              img.url,
              img.alt_text || String((existing as Record<string, unknown>).name),
              img.view_type || (idx === 0 ? "main" : "alternate"),
              idx
            );
          }
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const db = getDb();
    // Archive rather than hard-delete if referenced by orders
    const inOrders = db
      .prepare("SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?")
      .get(id) as { cnt: number };

    if (inOrders.cnt > 0) {
      db.prepare("UPDATE products SET is_available = 0 WHERE id = ?").run(id);
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "Product archived because it appears in existing orders.",
      });
    }

    db.prepare("DELETE FROM products WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
