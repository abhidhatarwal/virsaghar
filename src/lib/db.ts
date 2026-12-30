import fs from "node:fs";
import path from "node:path";
import type { Pool, PoolClient } from "pg";
import type { DatabaseSync } from "node:sqlite";

export interface DbClient {
  isPostgres: boolean;
  queryAll<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | undefined>;
  execute(sql: string, params?: unknown[]): Promise<{ changes: number }>;
}

const globalForDb = globalThis as unknown as {
  __virsaPgPool?: Pool;
  __virsaPgUrl?: string;
  __virsaSqliteDb?: DatabaseSync;
  __virsaSqlitePath?: string;
};

function convertPlaceholdersToPg(sql: string): string {
  let idx = 0;
  let inSingleQuote = false;
  let out = "";
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === "?" && !inSingleQuote) {
      idx++;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) {
      plain[k] = v.toISOString();
    } else {
      plain[k] = v;
    }
  }
  return plain;
}

function sanitizeSqliteParam(v: unknown): string | number | bigint | Uint8Array | null {
  if (v === undefined || v === null) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "number" || typeof v === "string" || typeof v === "bigint") return v;
  if (v instanceof Uint8Array) return v;
  return JSON.stringify(v);
}

function sanitizePgParam(v: unknown): unknown {
  if (v === undefined) return null;
  return v;
}

function wrapPgQueryable(runner: Pick<Pool | PoolClient, "query">): DbClient {
  return {
    isPostgres: true,
    async queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await runner.query(
        convertPlaceholdersToPg(sql),
        params.map(sanitizePgParam)
      );
      return res.rows.map((r) => normalizeRow(r as Record<string, unknown>)) as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await runner.query(
        convertPlaceholdersToPg(sql),
        params.map(sanitizePgParam)
      );
      return res.rows[0]
        ? (normalizeRow(res.rows[0] as Record<string, unknown>) as T)
        : undefined;
    },
    async execute(sql: string, params: unknown[] = []) {
      const res = await runner.query(
        convertPlaceholdersToPg(sql),
        params.map(sanitizePgParam)
      );
      return { changes: res.rowCount ?? 0 };
    },
  };
}

function resolveSqlitePath(): string {
  const configured = process.env.DATABASE_PATH;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "virsaghar.db");
}

function initializeSqliteSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      email_verified INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      house_flat TEXT NOT NULL,
      street_locality TEXT NOT NULL,
      landmark TEXT,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'India',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'collection' CHECK (type IN ('collection', 'occasion', 'heritage')),
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      craftsmanship_details TEXT NOT NULL DEFAULT '',
      material_care TEXT NOT NULL DEFAULT '',
      size_fit_notes TEXT NOT NULL DEFAULT '',
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      selling_price_inr INTEGER NOT NULL CHECK (selling_price_inr >= 0),
      original_price_inr INTEGER CHECK (original_price_inr IS NULL OR original_price_inr >= 0),
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 0,
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      published_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_published ON products(published_at DESC);

    CREATE TABLE IF NOT EXISTS product_collections (
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      PRIMARY KEY (product_id, collection_id)
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      view_type TEXT NOT NULL DEFAULT 'main' CHECK (view_type IN ('main', 'alternate', 'side', 'top', 'sole', 'detail', 'lifestyle')),
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      colour_name TEXT NOT NULL,
      colour_hex TEXT NOT NULL DEFAULT '#762F38',
      size TEXT NOT NULL,
      sku_variant TEXT UNIQUE NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      low_stock_threshold INTEGER NOT NULL DEFAULT 3,
      is_active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(product_id, colour_name, size)
    );
    CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
      discount_value INTEGER NOT NULL CHECK (discount_value > 0),
      min_order_inr INTEGER NOT NULL DEFAULT 0,
      max_discount_inr INTEGER,
      first_order_only INTEGER NOT NULL DEFAULT 0,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
      expires_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address_json TEXT NOT NULL,
      billing_address_json TEXT,
      delivery_method TEXT NOT NULL DEFAULT 'standard' CHECK (delivery_method IN ('standard', 'express', 'cod')),
      payment_method TEXT NOT NULL DEFAULT 'youpi' CHECK (payment_method IN ('youpi', 'razorpay', 'cod')),
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
      order_status TEXT NOT NULL DEFAULT 'Order Placed',
      subtotal_inr INTEGER NOT NULL,
      discount_inr INTEGER NOT NULL DEFAULT 0,
      shipping_inr INTEGER NOT NULL DEFAULT 0,
      total_inr INTEGER NOT NULL,
      coupon_code TEXT,
      gift_message TEXT,
      gift_packaging INTEGER NOT NULL DEFAULT 0,
      idempotency_key TEXT UNIQUE,
      tracking_number TEXT,
      shipping_partner TEXT,
      tracking_url TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
      product_name TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      colour_name TEXT NOT NULL,
      size TEXT NOT NULL,
      unit_price_inr INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total_inr INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      changed_by TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      gateway TEXT NOT NULL DEFAULT 'youpi',
      gateway_order_id TEXT,
      gateway_payment_id TEXT,
      gateway_signature TEXT,
      amount_inr INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'created',
      raw_payload_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      provider TEXT NOT NULL DEFAULT 'shiprocket',
      awb_code TEXT,
      courier_name TEXT,
      shiprocket_order_id TEXT,
      tracking_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      estimated_delivery TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      review_text TEXT NOT NULL,
      photo_url TEXT,
      is_verified_purchase INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'hidden')),
      admin_reply TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

    CREATE TABLE IF NOT EXISTS back_in_stock_requests (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      phone TEXT,
      notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_enquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      order_number TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      consent_granted INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
      recipient TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

async function getRawSqlite(): Promise<DatabaseSync> {
  const dbPath = resolveSqlitePath();
  if (globalForDb.__virsaSqliteDb && globalForDb.__virsaSqlitePath === dbPath) {
    return globalForDb.__virsaSqliteDb;
  }
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const { DatabaseSync: SqliteSync } = await import("node:sqlite");
  const db = new SqliteSync(dbPath);
  initializeSqliteSchema(db);
  globalForDb.__virsaSqliteDb = db;
  globalForDb.__virsaSqlitePath = dbPath;
  return db;
}

async function getRawPgPool(): Promise<Pool> {
  const url = process.env.DATABASE_URL!;
  if (globalForDb.__virsaPgPool && globalForDb.__virsaPgUrl === url) {
    return globalForDb.__virsaPgPool;
  }
  const { Pool: PgPool } = await import("pg");
  const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
  const pool = new PgPool({
    connectionString: url,
    max: 5,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
  globalForDb.__virsaPgPool = pool;
  globalForDb.__virsaPgUrl = url;
  return pool;
}

export function isPostgresMode(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

export async function getDb(): Promise<DbClient> {
  if (isPostgresMode()) {
    const pool = await getRawPgPool();
    return wrapPgQueryable(pool);
  }

  const sqlite = await getRawSqlite();
  return {
    isPostgres: false,
    async queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const clean = params.map(sanitizeSqliteParam);
      const rows = sqlite.prepare(sql).all(...clean) as Record<string, unknown>[];
      return rows.map(normalizeRow) as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const clean = params.map(sanitizeSqliteParam);
      const row = sqlite.prepare(sql).get(...clean) as Record<string, unknown> | undefined;
      return row ? (normalizeRow(row) as T) : undefined;
    },
    async execute(sql: string, params: unknown[] = []) {
      const clean = params.map(sanitizeSqliteParam);
      const res = sqlite.prepare(sql).run(...clean);
      return { changes: Number(res.changes ?? 0) };
    },
  };
}

export async function withTransaction<T>(
  fn: (tx: DbClient) => Promise<T>
): Promise<T> {
  if (isPostgresMode()) {
    const pool = await getRawPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(wrapPgQueryable(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  const sqlite = await getRawSqlite();
  const client: DbClient = {
    isPostgres: false,
    async queryAll<U = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const rows = sqlite
        .prepare(sql)
        .all(...params.map(sanitizeSqliteParam)) as Record<string, unknown>[];
      return rows.map(normalizeRow) as U[];
    },
    async queryOne<U = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const row = sqlite
        .prepare(sql)
        .get(...params.map(sanitizeSqliteParam)) as Record<string, unknown> | undefined;
      return row ? (normalizeRow(row) as U) : undefined;
    },
    async execute(sql: string, params: unknown[] = []) {
      const res = sqlite.prepare(sql).run(...params.map(sanitizeSqliteParam));
      return { changes: Number(res.changes ?? 0) };
    },
  };

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    const result = await fn(client);
    sqlite.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      sqlite.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw error;
  }
}
