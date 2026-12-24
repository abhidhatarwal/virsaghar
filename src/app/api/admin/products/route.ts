import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { adminErrorResponse } from "@/lib/admin-guard";
import { getDb, withTransaction } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { queryProducts } from "@/lib/catalog";
import { logStaffActivity } from "@/lib/portal";

export async function GET() {
  try {
    await requireCapability("products");
    await ensureSeeded();
    const db = await getDb();
    const rows = await db.queryAll<Record<string, unknown>>(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC`
    );

    const availableResult = await queryProducts({ limit: 200 });
    const map = new Map(availableResult.products.map((p) => [p.id, p]));

    const allProducts = await Promise.all(
      rows.map(async (r) => {
        const existing = map.get(String(r.id));
        if (existing) return existing;
        const variants = await db.queryAll<Record<string, unknown>>(
          "SELECT * FROM product_variants WHERE product_id = ?",
          [String(r.id)]
        );
        const images = await db.queryAll<Record<string, unknown>>(
          "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC",
          [String(r.id)]
        );
        return {
          ...r,
          images,
          variants,
          collections: [],
          total_stock: variants.reduce(
            (s, v) => s + Number(v.stock_quantity || 0),
            0
          ),
        };
      })
    );

    const categories = await db.queryAll(
      "SELECT * FROM categories ORDER BY sort_order ASC"
    );
    const collections = await db.queryAll(
      "SELECT * FROM collections ORDER BY sort_order ASC"
    );

    return NextResponse.json({ products: allProducts, categories, collections });
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireCapability("products");
    if (actor.role !== "admin" && actor.department !== "brand_marketing") {
      return NextResponse.json(
        { error: "Brand & Marketing or Admin access required to create products." },
        { status: 403 }
      );
    }
    const body = (await req.json()) as {
      name?: string;
      slug?: string;
      sku?: string;
      short_description?: string;
      description?: string;
      craftsmanship_details?: string;
      material_care?: string;
      size_fit_notes?: string;
      category_id?: string | null;
      collection_ids?: string[];
      selling_price_inr?: number;
      original_price_inr?: number | null;
      is_featured?: boolean;
      is_bestseller?: boolean;
      is_new_arrival?: boolean;
      is_available?: boolean;
      is_demo?: boolean;
      seo_title?: string;
      seo_description?: string;
      images?: { url: string; alt_text?: string; view_type?: string }[];
      variants?: {
        colour_name: string;
        colour_hex: string;
        size: string;
        stock_quantity: number;
      }[];
    };

    if (!body.name?.trim() || !body.sku?.trim() || !body.selling_price_inr) {
      return NextResponse.json(
        { error: "Product name, SKU, and selling price are required." },
        { status: 400 }
      );
    }

    const slug = (
      body.slug?.trim() ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    ).toLowerCase();

    const productId = crypto.randomUUID();

    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO products (
          id, slug, sku, name, short_description, description,
          craftsmanship_details, material_care, size_fit_notes,
          category_id, selling_price_inr, original_price_inr,
          is_featured, is_bestseller, is_new_arrival, is_available, is_demo,
          seo_title, seo_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          slug,
          body.sku!.trim().toUpperCase(),
          body.name!.trim(),
          body.short_description?.trim() || body.name!.trim(),
          body.description?.trim() || body.short_description?.trim() || "",
          body.craftsmanship_details?.trim() || "",
          body.material_care?.trim() || "",
          body.size_fit_notes?.trim() || "",
          body.category_id || null,
          Number(body.selling_price_inr),
          body.original_price_inr ? Number(body.original_price_inr) : null,
          Boolean(body.is_featured),
          Boolean(body.is_bestseller),
          Boolean(body.is_new_arrival),
          body.is_available !== false,
          Boolean(body.is_demo),
          body.seo_title?.trim() || `${body.name!.trim()} | VIRSA GHAR`,
          body.seo_description?.trim() || body.short_description?.trim() || "",
        ]
      );

      for (const colId of body.collection_ids || []) {
        await tx.execute(
          "INSERT INTO product_collections (product_id, collection_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
          [productId, colId]
        );
      }

      const imgs =
        body.images && body.images.length > 0
          ? body.images
          : [
              {
                url: "/images/demo/prod-maroon-phulkari.jpg",
                view_type: "main",
                alt_text: body.name!,
              },
            ];

      for (let idx = 0; idx < imgs.length; idx++) {
        const img = imgs[idx];
        await tx.execute(
          `INSERT INTO product_images (id, product_id, url, alt_text, view_type, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            productId,
            img.url,
            img.alt_text || body.name!,
            img.view_type || (idx === 0 ? "main" : "alternate"),
            idx,
          ]
        );
      }

      const vars =
        body.variants && body.variants.length > 0
          ? body.variants
          : ["5", "6", "7", "8"].map((sz) => ({
              colour_name: "Maroon",
              colour_hex: "#762F38",
              size: sz,
              stock_quantity: 5,
            }));

      for (const v of vars) {
        await tx.execute(
          `INSERT INTO product_variants (
            id, product_id, colour_name, colour_hex, size, sku_variant, stock_quantity, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
          [
            crypto.randomUUID(),
            productId,
            v.colour_name,
            v.colour_hex || "#762F38",
            v.size,
            `${body.sku!.trim().toUpperCase()}-${v.colour_name.slice(0, 3).toUpperCase()}-${v.size}`,
            Math.max(0, Number(v.stock_quantity || 0)),
          ]
        );
      }
    });

    await logStaffActivity({
      actorEmail: actor.email,
      actorName: actor.full_name,
      department: actor.department || "executive",
      action: "Created Product",
      target: body.sku!.trim().toUpperCase(),
      details: body.name!.trim(),
    });

    return NextResponse.json({ ok: true, id: productId, slug }, { status: 201 });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
