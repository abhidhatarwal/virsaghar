import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import type {
  Category,
  Collection,
  ImageViewType,
  ProductImage,
  ProductVariant,
  ProductWithDetails,
  Review,
} from "./types";

export interface CatalogFilters {
  categorySlug?: string;
  collectionSlug?: string;
  colour?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  bestsellerOnly?: boolean;
  newArrivalOnly?: boolean;
  featuredOnly?: boolean;
  q?: string;
  sort?: "recommended" | "newest" | "price_asc" | "price_desc" | "bestselling" | "rating";
  page?: number;
  limit?: number;
}

async function hydrateProducts(
  rows: Record<string, unknown>[]
): Promise<ProductWithDetails[]> {
  if (rows.length === 0) return [];
  const db = await getDb();
  const ids = rows.map((r) => String(r.id));
  const placeholders = ids.map(() => "?").join(",");

  const imagesRows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
    ids
  );

  const variantsRows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) AND is_active = TRUE ORDER BY CAST(size AS INT) ASC`,
    ids
  );

  const colRows = await db.queryAll<Record<string, unknown>>(
    `SELECT pc.product_id, c.id, c.slug, c.name, c.type
     FROM product_collections pc
     JOIN collections c ON c.id = pc.collection_id
     WHERE pc.product_id IN (${placeholders})`,
    ids
  );

  const reviewStats = await db.queryAll<Record<string, unknown>>(
    `SELECT product_id, AVG(rating) as avg_rating, COUNT(*) as cnt
     FROM reviews
     WHERE product_id IN (${placeholders}) AND status = 'approved'
     GROUP BY product_id`,
    ids
  );

  const imgMap = new Map<string, ProductImage[]>();
  for (const r of imagesRows) {
    const pid = String(r.product_id);
    if (!imgMap.has(pid)) imgMap.set(pid, []);
    imgMap.get(pid)!.push({
      id: String(r.id),
      product_id: pid,
      url: String(r.url),
      alt_text: String(r.alt_text),
      view_type: r.view_type as ImageViewType,
      sort_order: Number(r.sort_order),
    });
  }

  const varMap = new Map<string, ProductVariant[]>();
  for (const r of variantsRows) {
    const pid = String(r.product_id);
    if (!varMap.has(pid)) varMap.set(pid, []);
    varMap.get(pid)!.push({
      id: String(r.id),
      product_id: pid,
      colour_name: String(r.colour_name),
      colour_hex: String(r.colour_hex),
      size: String(r.size),
      sku_variant: String(r.sku_variant),
      stock_quantity: Number(r.stock_quantity),
      low_stock_threshold: Number(r.low_stock_threshold),
      is_active: Boolean(r.is_active),
    });
  }

  const colMap = new Map<
    string,
    { id: string; slug: string; name: string; type: string }[]
  >();
  for (const r of colRows) {
    const pid = String(r.product_id);
    if (!colMap.has(pid)) colMap.set(pid, []);
    colMap.get(pid)!.push({
      id: String(r.id),
      slug: String(r.slug),
      name: String(r.name),
      type: String(r.type),
    });
  }

  const statMap = new Map<string, { avg: number; cnt: number }>();
  for (const r of reviewStats) {
    statMap.set(String(r.product_id), {
      avg: Number(r.avg_rating || 0),
      cnt: Number(r.cnt || 0),
    });
  }

  return rows.map((r) => {
    const id = String(r.id);
    const variants = varMap.get(id) || [];
    const totalStock = variants.reduce((acc, v) => acc + v.stock_quantity, 0);
    const stats = statMap.get(id) || { avg: 0, cnt: 0 };

    return {
      id,
      slug: String(r.slug),
      sku: String(r.sku),
      name: String(r.name),
      short_description: String(r.short_description),
      description: String(r.description),
      craftsmanship_details: String(r.craftsmanship_details || ""),
      material_care: String(r.material_care || ""),
      size_fit_notes: String(r.size_fit_notes || ""),
      category_id: r.category_id ? String(r.category_id) : null,
      category_name: r.category_name ? String(r.category_name) : null,
      category_slug: r.category_slug ? String(r.category_slug) : null,
      selling_price_inr: Number(r.selling_price_inr),
      original_price_inr:
        r.original_price_inr !== null ? Number(r.original_price_inr) : null,
      is_featured: Boolean(r.is_featured),
      is_bestseller: Boolean(r.is_bestseller),
      is_new_arrival: Boolean(r.is_new_arrival),
      is_available: Boolean(r.is_available),
      is_demo: Boolean(r.is_demo),
      seo_title: String(r.seo_title || ""),
      seo_description: String(r.seo_description || ""),
      published_at: String(r.published_at),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      images: imgMap.get(id) || [],
      variants,
      collections: colMap.get(id) || [],
      avg_rating: Number(stats.avg.toFixed(1)),
      review_count: stats.cnt,
      total_stock: totalStock,
    };
  });
}

export async function queryProducts(filters: CatalogFilters = {}): Promise<{
  products: ProductWithDetails[];
  total: number;
}> {
  await ensureSeeded();
  const db = await getDb();

  const where: string[] = ["p.is_available = TRUE"];
  const params: (string | number)[] = [];

  if (filters.categorySlug) {
    where.push("c.slug = ?");
    params.push(filters.categorySlug);
  }

  if (filters.collectionSlug) {
    where.push(
      `EXISTS (
        SELECT 1 FROM product_collections pc
        JOIN collections col ON col.id = pc.collection_id
        WHERE pc.product_id = p.id AND col.slug = ?
      )`
    );
    params.push(filters.collectionSlug);
  }

  if (filters.colour) {
    where.push(
      `EXISTS (
        SELECT 1 FROM product_variants pv
        WHERE pv.product_id = p.id AND LOWER(pv.colour_name) = LOWER(?) AND pv.is_active = TRUE
      )`
    );
    params.push(filters.colour);
  }

  if (filters.size) {
    where.push(
      `EXISTS (
        SELECT 1 FROM product_variants pv
        WHERE pv.product_id = p.id AND pv.size = ? AND pv.stock_quantity > 0 AND pv.is_active = TRUE
      )`
    );
    params.push(filters.size);
  }

  if (typeof filters.minPrice === "number") {
    where.push("p.selling_price_inr >= ?");
    params.push(filters.minPrice);
  }

  if (typeof filters.maxPrice === "number") {
    where.push("p.selling_price_inr <= ?");
    params.push(filters.maxPrice);
  }

  if (filters.inStockOnly) {
    where.push(
      `EXISTS (
        SELECT 1 FROM product_variants pv
        WHERE pv.product_id = p.id AND pv.stock_quantity > 0 AND pv.is_active = TRUE
      )`
    );
  }

  if (filters.bestsellerOnly) {
    where.push("p.is_bestseller = TRUE");
  }

  if (filters.newArrivalOnly) {
    where.push("p.is_new_arrival = TRUE");
  }

  if (filters.featuredOnly) {
    where.push("p.is_featured = TRUE");
  }

  if (filters.q && filters.q.trim()) {
    const term = `%${filters.q.trim().toLowerCase()}%`;
    where.push(
      `(
        LOWER(p.name) LIKE ?
        OR LOWER(p.short_description) LIKE ?
        OR LOWER(p.description) LIKE ?
        OR LOWER(p.sku) LIKE ?
        OR LOWER(COALESCE(c.name, '')) LIKE ?
        OR EXISTS (
          SELECT 1 FROM product_collections pc2
          JOIN collections col2 ON col2.id = pc2.collection_id
          WHERE pc2.product_id = p.id AND LOWER(col2.name) LIKE ?
        )
        OR EXISTS (
          SELECT 1 FROM product_variants pv2
          WHERE pv2.product_id = p.id AND LOWER(pv2.colour_name) LIKE ?
        )
      )`
    );
    params.push(term, term, term, term, term, term, term);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = "ORDER BY p.is_featured DESC, p.published_at DESC";
  switch (filters.sort) {
    case "newest":
      orderSql = "ORDER BY p.published_at DESC";
      break;
    case "price_asc":
      orderSql = "ORDER BY p.selling_price_inr ASC";
      break;
    case "price_desc":
      orderSql = "ORDER BY p.selling_price_inr DESC";
      break;
    case "bestselling":
      orderSql = "ORDER BY p.is_bestseller DESC, p.published_at DESC";
      break;
    case "rating":
      orderSql =
        "ORDER BY (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') DESC, p.is_bestseller DESC";
      break;
  }

  const countRow = await db.queryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) as cnt
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ${whereSql}`,
    params
  );

  const limit = filters.limit ?? 24;
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ${whereSql}
     ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    products: await hydrateProducts(rows),
    total: Number(countRow?.cnt ?? 0),
  };
}

export async function getProductBySlug(
  slug: string
): Promise<ProductWithDetails | null> {
  await ensureSeeded();
  const db = await getDb();
  const row = await db.queryOne<Record<string, unknown>>(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ?`,
    [slug]
  );

  if (!row) return null;
  const list = await hydrateProducts([row]);
  return list[0] || null;
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  await ensureSeeded();
  const db = await getDb();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC`,
    [productId]
  );

  return rows.map((r) => ({
    id: String(r.id),
    product_id: String(r.product_id),
    user_id: r.user_id ? String(r.user_id) : null,
    order_id: r.order_id ? String(r.order_id) : null,
    customer_name: String(r.customer_name),
    rating: Number(r.rating),
    review_text: String(r.review_text),
    photo_url: r.photo_url ? String(r.photo_url) : null,
    is_verified_purchase: Boolean(r.is_verified_purchase),
    status: r.status as Review["status"],
    admin_reply: r.admin_reply ? String(r.admin_reply) : null,
    created_at: String(r.created_at),
  }));
}

export async function getApprovedReviewsForHome(limit = 6): Promise<Review[]> {
  await ensureSeeded();
  const db = await getDb();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT r.*, p.name as product_name
     FROM reviews r
     JOIN products p ON p.id = r.product_id
     WHERE r.status = 'approved'
     ORDER BY r.created_at DESC
     LIMIT ?`,
    [limit]
  );

  return rows.map((r) => ({
    id: String(r.id),
    product_id: String(r.product_id),
    product_name: r.product_name ? String(r.product_name) : undefined,
    user_id: r.user_id ? String(r.user_id) : null,
    order_id: r.order_id ? String(r.order_id) : null,
    customer_name: String(r.customer_name),
    rating: Number(r.rating),
    review_text: String(r.review_text),
    photo_url: r.photo_url ? String(r.photo_url) : null,
    is_verified_purchase: Boolean(r.is_verified_purchase),
    status: r.status as Review["status"],
    admin_reply: r.admin_reply ? String(r.admin_reply) : null,
    created_at: String(r.created_at),
  }));
}

export async function getCategories(): Promise<Category[]> {
  await ensureSeeded();
  const db = await getDb();
  const rows = await db.queryAll<Record<string, unknown>>(
    "SELECT * FROM categories WHERE is_active = TRUE ORDER BY sort_order ASC"
  );
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description),
    image_url: String(r.image_url),
    sort_order: Number(r.sort_order),
    is_active: Boolean(r.is_active),
  }));
}

export async function getCollections(type?: Collection["type"]): Promise<Collection[]> {
  await ensureSeeded();
  const db = await getDb();
  const rows = type
    ? await db.queryAll<Record<string, unknown>>(
        "SELECT * FROM collections WHERE is_active = TRUE AND type = ? ORDER BY sort_order ASC",
        [type]
      )
    : await db.queryAll<Record<string, unknown>>(
        "SELECT * FROM collections WHERE is_active = TRUE ORDER BY sort_order ASC"
      );

  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    subtitle: String(r.subtitle),
    description: String(r.description),
    image_url: String(r.image_url),
    type: r.type as Collection["type"],
    sort_order: Number(r.sort_order),
    is_active: Boolean(r.is_active),
  }));
}

export async function getAvailableColours(): Promise<
  { name: string; hex: string; count: number }[]
> {
  await ensureSeeded();
  const db = await getDb();
  const rows = await db.queryAll<Record<string, unknown>>(
    `SELECT pv.colour_name as name, MIN(pv.colour_hex) as hex, COUNT(DISTINCT pv.product_id) as count
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     WHERE pv.is_active = TRUE AND pv.stock_quantity > 0 AND p.is_available = TRUE
     GROUP BY pv.colour_name
     ORDER BY count DESC, pv.colour_name ASC`
  );
  return rows.map((r) => ({
    name: String(r.name),
    hex: String(r.hex),
    count: Number(r.count),
  }));
}
