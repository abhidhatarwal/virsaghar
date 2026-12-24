import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin, requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb, withTransaction } from "@/lib/db";
import { logStaffActivity } from "@/lib/portal";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireCapability("products");
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;

    // Inventory staff can update variants/stock; Brand & Marketing can update catalog copy/images
    if (actor.role !== "admin" && actor.department === "inventory_dispatch") {
      const allowedKeys = new Set(["variants", "is_available"]);
      const keys = Object.keys(body);
      if (keys.some((k) => !allowedKeys.has(k))) {
        return NextResponse.json(
          { error: "Inventory & Dispatch can only update variant stock and availability." },
          { status: 403 }
        );
      }
    }

    const db = await getDb();
    const existing = await db.queryOne<Record<string, unknown>>(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await withTransaction(async (tx) => {
      await tx.execute(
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
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          body.name !== undefined ? String(body.name) : null,
          body.short_description !== undefined ? String(body.short_description) : null,
          body.description !== undefined ? String(body.description) : null,
          body.craftsmanship_details !== undefined
            ? String(body.craftsmanship_details)
            : null,
          body.material_care !== undefined ? String(body.material_care) : null,
          body.size_fit_notes !== undefined ? String(body.size_fit_notes) : null,
          body.category_id !== undefined
            ? body.category_id
              ? String(body.category_id)
              : null
            : null,
          body.selling_price_inr !== undefined ? Number(body.selling_price_inr) : null,
          body.original_price_inr !== undefined
            ? body.original_price_inr
              ? Number(body.original_price_inr)
              : null
            : (existing.original_price_inr as number | null),
          body.is_featured !== undefined ? Boolean(body.is_featured) : null,
          body.is_bestseller !== undefined ? Boolean(body.is_bestseller) : null,
          body.is_new_arrival !== undefined ? Boolean(body.is_new_arrival) : null,
          body.is_available !== undefined ? Boolean(body.is_available) : null,
          body.seo_title !== undefined ? String(body.seo_title) : null,
          body.seo_description !== undefined ? String(body.seo_description) : null,
          id,
        ]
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
            await tx.execute(
              "UPDATE product_variants SET stock_quantity = ? WHERE id = ? AND product_id = ?",
              [Math.max(0, Number(v.stock_quantity || 0)), v.id, id]
            );
          } else if (v.colour_name && v.size) {
            const sku = `${String(existing.sku)}-${v.colour_name
              .slice(0, 3)
              .toUpperCase()}-${v.size}`;
            await tx.execute(
              `INSERT INTO product_variants (id, product_id, colour_name, colour_hex, size, sku_variant, stock_quantity, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)
               ON CONFLICT(product_id, colour_name, size) DO UPDATE SET stock_quantity = excluded.stock_quantity`,
              [
                crypto.randomUUID(),
                id,
                v.colour_name,
                v.colour_hex || "#762F38",
                v.size,
                sku,
                Math.max(0, Number(v.stock_quantity || 0)),
              ]
            );
          }
        }
      }

      if (Array.isArray(body.images)) {
        await tx.execute("DELETE FROM product_images WHERE product_id = ?", [id]);
        const imgs = body.images as {
          url: string;
          alt_text?: string;
          view_type?: string;
        }[];
        for (let idx = 0; idx < imgs.length; idx++) {
          const img = imgs[idx];
          await tx.execute(
            `INSERT INTO product_images (id, product_id, url, alt_text, view_type, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              crypto.randomUUID(),
              id,
              img.url,
              img.alt_text || String(existing.name),
              img.view_type || (idx === 0 ? "main" : "alternate"),
              idx,
            ]
          );
        }
      }
    });

    await logStaffActivity({
      actorEmail: actor.email,
      actorName: actor.full_name,
      department: actor.department || "executive",
      action: "Updated Product / Stock",
      target: String(existing.sku || id),
      details: String(existing.name || ""),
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
    const admin = await requireAdmin();
    const { id } = await context.params;
    const db = await getDb();
    const inOrders = await db.queryOne<{ cnt: number | string }>(
      "SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?",
      [id]
    );

    if (Number(inOrders?.cnt ?? 0) > 0) {
      await db.execute("UPDATE products SET is_available = FALSE WHERE id = ?", [id]);
      await logStaffActivity({
        actorEmail: admin.email,
        actorName: admin.full_name,
        department: "executive",
        action: "Archived Product",
        target: id,
      });
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "Product archived because it appears in existing orders.",
      });
    }

    await db.execute("DELETE FROM products WHERE id = ?", [id]);
    await logStaffActivity({
      actorEmail: admin.email,
      actorName: admin.full_name,
      department: "executive",
      action: "Deleted Product",
      target: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
