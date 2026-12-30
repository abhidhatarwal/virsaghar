import crypto from "node:crypto";
import { getDb, withTransaction } from "./db";
import { hashPassword } from "./auth";
import { ensurePortalSchema } from "./portal";
import {
  DEFAULT_SITE_SETTINGS,
  PRODUCTION_FAQS,
  PRODUCTION_POLICIES,
  PRODUCTION_SIZE_CHART,
} from "./settings";

const globalForSeed = globalThis as unknown as {
  __virsaSeeded?: boolean;
  __virsaSeedPromise?: Promise<void>;
};

function resolveSeedPassword(envValue: string | undefined, devDefault: string): string {
  const cleaned = envValue?.trim();
  if (cleaned) return cleaned;
  if (process.env.VERCEL === "1") {
    return crypto.randomBytes(24).toString("base64url");
  }
  return devDefault;
}

export async function ensureSeeded(): Promise<void> {
  if (globalForSeed.__virsaSeeded) return;
  if (globalForSeed.__virsaSeedPromise) {
    await globalForSeed.__virsaSeedPromise;
    return;
  }

  globalForSeed.__virsaSeedPromise = (async () => {
    const db = await getDb();

    const settingsRow = await db.queryOne("SELECT key FROM site_settings WHERE key = 'main'");
    if (!settingsRow) {
      await db.execute(
        "INSERT INTO site_settings (key, value_json) VALUES ('main', ?) ON CONFLICT (key) DO NOTHING",
        [JSON.stringify(DEFAULT_SITE_SETTINGS)]
      );
    }

    const adminAccounts = [
      {
        id: "usr-admin-abhi",
        email: "abhi@virsaghar.shop",
        fullName: "Abhi",
        password: resolveSeedPassword(process.env.ADMIN_ABHI_PASSWORD, "Abhi@virsa9"),
      },
      {
        id: "usr-admin-bharat",
        email: "bharat@virsaghar.shop",
        fullName: "Bharat Jindal",
        password: resolveSeedPassword(process.env.ADMIN_BHARAT_PASSWORD, "Bharat@virsa7"),
      },
    ];

    // Enforce that ONLY these 2 admin accounts exist in the database
    await db.execute(
      "DELETE FROM users WHERE role = 'admin' AND LOWER(email) NOT IN ('abhi@virsaghar.shop', 'bharat@virsaghar.shop')"
    );

    const adminSyncRow = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'admin_accounts_v2'"
    );

    for (const adm of adminAccounts) {
      const existing = await db.queryOne<{ id: string; role: string; is_active: unknown }>(
        "SELECT id, role, is_active FROM users WHERE LOWER(email) = ?",
        [adm.email]
      );
      if (!existing) {
        await db.execute(
          `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
           VALUES (?, ?, NULL, ?, ?, 'admin', TRUE, TRUE)`,
          [adm.id, adm.email, adm.fullName, hashPassword(adm.password)]
        );
      } else if (!adminSyncRow || existing.role !== "admin" || !existing.is_active) {
        await db.execute(
          `UPDATE users
           SET email = ?, full_name = ?, password_hash = ?, role = 'admin', email_verified = TRUE, is_active = TRUE, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [adm.email, adm.fullName, hashPassword(adm.password), existing.id]
        );
      }
    }

    if (!adminSyncRow) {
      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('admin_accounts_v2', ?, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
        [JSON.stringify({ admins: adminAccounts.map((a) => a.email) })]
      );
    }

    const staffSyncRow = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'staff_profiles_v1'"
    );
    if (!staffSyncRow) {
      await ensurePortalSchema(db);
      const nowIso = new Date().toISOString();

      const execProfiles = [
        {
          id: "usr-admin-abhi",
          department: "executive",
          jobTitle: "CEO",
          reportsTo: "",
        },
        {
          id: "usr-admin-bharat",
          department: "executive",
          jobTitle: "COO",
          reportsTo: "",
        },
      ];

      for (const ep of execProfiles) {
        const u = await db.queryOne<{ id: string }>(
          "SELECT id FROM users WHERE id = ?",
          [ep.id]
        );
        if (u) {
          await db.execute(
            `INSERT INTO staff_profiles (user_id, department, job_title, reports_to_email, is_active, created_at, updated_at)
             VALUES (?, ?, ?, ?, 1, ?, ?)
             ON CONFLICT (user_id) DO NOTHING`,
            [u.id, ep.department, ep.jobTitle, ep.reportsTo, nowIso, nowIso]
          );
        }
      }

      const deptAccounts = [
        {
          id: "usr-dept-brand",
          email: "brand@virsaghar.shop",
          fullName: "Brand & Marketing VP",
          password: resolveSeedPassword(process.env.STAFF_BRAND_PASSWORD, "Brand@virsa9"),
          department: "brand_marketing",
          jobTitle: "VP — Brand & Marketing",
          reportsTo: "abhi@virsaghar.shop",
        },
        {
          id: "usr-dept-tech",
          email: "tech@virsaghar.shop",
          fullName: "Tech & Support VP",
          password: resolveSeedPassword(process.env.STAFF_TECH_PASSWORD, "Tech@virsa9"),
          department: "tech_support",
          jobTitle: "VP — Tech & Support",
          reportsTo: "abhi@virsaghar.shop",
        },
        {
          id: "usr-dept-store",
          email: "store@virsaghar.shop",
          fullName: "Inventory & Dispatch VP",
          password: resolveSeedPassword(process.env.STAFF_STORE_PASSWORD, "Store@virsa7"),
          department: "inventory_dispatch",
          jobTitle: "VP — Inventory & Dispatch",
          reportsTo: "bharat@virsaghar.shop",
        },
        {
          id: "usr-dept-finance",
          email: "finance@virsaghar.shop",
          fullName: "Finance & Accounts VP",
          password: resolveSeedPassword(process.env.STAFF_FINANCE_PASSWORD, "Finance@virsa7"),
          department: "finance_accounts",
          jobTitle: "VP — Finance & Accounts",
          reportsTo: "bharat@virsaghar.shop",
        },
      ];

      for (const dept of deptAccounts) {
        let userId = dept.id;
        const existing = await db.queryOne<{ id: string }>(
          "SELECT id FROM users WHERE LOWER(email) = ?",
          [dept.email]
        );
        if (!existing) {
          await db.execute(
            `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
             VALUES (?, ?, NULL, ?, ?, 'customer', TRUE, TRUE)`,
            [dept.id, dept.email, dept.fullName, hashPassword(dept.password)]
          );
        } else {
          userId = existing.id;
        }

        await db.execute(
          `INSERT INTO staff_profiles (user_id, department, job_title, reports_to_email, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, 1, ?, ?)
           ON CONFLICT (user_id) DO NOTHING`,
          [userId, dept.department, dept.jobTitle, dept.reportsTo, nowIso, nowIso]
        );
      }

      const existingMsg = await db.queryOne<{ id: string }>(
        "SELECT id FROM team_messages LIMIT 1"
      );
      if (!existingMsg) {
        await db.execute(
          `INSERT INTO team_messages (id, channel, sender_user_id, sender_name, sender_email, sender_department, recipient_email, subject, body, priority, is_pinned, created_at)
           VALUES (?, 'all-team', 'usr-admin-abhi', 'Abhi', 'abhi@virsaghar.shop', 'executive', '', 'Welcome to VIRSA GHAR Staff Portal', ?, 'normal', 1, ?)`,
          [
            "msg-welcome-v1",
            "Welcome team! All departments (Brand & Marketing, Tech & Support, Inventory & Dispatch, Finance & Accounts) can use this unified portal for daily operations, internal messaging, task handoffs, and customer lookup.",
            nowIso,
          ]
        );
      }

      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('staff_profiles_v1', ?, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
        [JSON.stringify({ departments: deptAccounts.map((d) => d.email) })]
      );
    }

    const titlesV2Row = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'staff_titles_v2'"
    );
    if (!titlesV2Row) {
      await ensurePortalSchema(db);
      const titleUpdates: Array<[string, string, string?]> = [
        ["usr-admin-abhi", "CEO"],
        ["usr-admin-bharat", "COO"],
        ["usr-dept-brand", "VP — Brand & Marketing", "Brand & Marketing VP"],
        ["usr-dept-tech", "VP — Tech & Support", "Tech & Support VP"],
        ["usr-dept-store", "VP — Inventory & Dispatch", "Inventory & Dispatch VP"],
        ["usr-dept-finance", "VP — Finance & Accounts", "Finance & Accounts VP"],
      ];
      for (const [uid, title, fullName] of titleUpdates) {
        await db.execute(
          `UPDATE staff_profiles SET job_title = ?, updated_at = ? WHERE user_id = ?`,
          [title, new Date().toISOString(), uid]
        );
        if (fullName) {
          await db.execute(
            `UPDATE users SET full_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [fullName, uid]
          );
        }
      }
      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('staff_titles_v2', '{"applied":true}', CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO NOTHING`
      );
    }

    const bharatNameSync = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'bharat_name_v1'"
    );
    if (!bharatNameSync) {
      await db.execute(
        `UPDATE users SET full_name = 'Bharat Jindal', updated_at = CURRENT_TIMESTAMP
         WHERE (id = 'usr-admin-bharat' OR LOWER(email) = 'bharat@virsaghar.shop')
           AND (full_name IS NULL OR TRIM(full_name) = '' OR LOWER(TRIM(full_name)) = 'bharat')`
      );
      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('bharat_name_v1', '{"applied":true}', CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO NOTHING`
      );
    }

    if (db.isPostgres) {
      const rlsSync = await db.queryOne(
        "SELECT key FROM site_settings WHERE key = 'rls_hardening_v1'"
      );
      if (!rlsSync) {
        const pgTables = [
          "users",
          "addresses",
          "categories",
          "collections",
          "products",
          "product_collections",
          "product_images",
          "product_variants",
          "coupons",
          "orders",
          "order_items",
          "order_status_history",
          "payments",
          "shipments",
          "wishlists",
          "reviews",
          "back_in_stock_requests",
          "contact_enquiries",
          "newsletter_subscribers",
          "notification_logs",
          "site_settings",
          "staff_profiles",
          "team_messages",
          "staff_tasks",
          "staff_activity_logs",
          "sent_emails",
          "analytics_events",
        ];
        for (const tbl of pgTables) {
          try {
            await db.execute(`ALTER TABLE IF EXISTS ${tbl} ENABLE ROW LEVEL SECURITY`);
          } catch {
            // Skip tables not yet created dynamically
          }
        }
        await db.execute(
          `INSERT INTO site_settings (key, value_json, updated_at)
           VALUES ('rls_hardening_v1', '{"applied":true}', CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO NOTHING`
        );
      }

      const pgPaySync = await db.queryOne(
        "SELECT key FROM site_settings WHERE key = 'youpi_payment_method_v1'"
      );
      if (!pgPaySync) {
        try {
          await db.execute(
            `ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check`
          );
          await db.execute(
            `ALTER TABLE orders ADD CONSTRAINT orders_payment_method_check CHECK (payment_method IN ('youpi', 'razorpay', 'cod'))`
          );
          await db.execute(
            `ALTER TABLE orders ALTER COLUMN payment_method SET DEFAULT 'youpi'`
          );
          await db.execute(
            `ALTER TABLE payments ALTER COLUMN gateway SET DEFAULT 'youpi'`
          );
        } catch {
          // Ignore if schema already updated or permission limited
        }
        await db.execute(
          `INSERT INTO site_settings (key, value_json, updated_at)
           VALUES ('youpi_payment_method_v1', '{"applied":true}', CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO NOTHING`
        );
      }
    } else {
      const sqPaySync = await db.queryOne(
        "SELECT key FROM site_settings WHERE key = 'youpi_payment_method_v1'"
      );
      if (!sqPaySync) {
        const tbl = await db.queryOne<{ sql: string }>(
          "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'orders'"
        );
        if (tbl?.sql && !tbl.sql.includes("'youpi'")) {
          await db.execute("PRAGMA foreign_keys = OFF");
          await db.execute(`
            CREATE TABLE orders_youpi_mig (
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
            )
          `);
          await db.execute("INSERT INTO orders_youpi_mig SELECT * FROM orders");
          await db.execute("DROP TABLE orders");
          await db.execute("ALTER TABLE orders_youpi_mig RENAME TO orders");
          await db.execute(
            "CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number)"
          );
          await db.execute(
            "CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)"
          );
          await db.execute(
            "CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC)"
          );
          await db.execute("PRAGMA foreign_keys = ON");
        }
        await db.execute(
          `INSERT INTO site_settings (key, value_json, updated_at)
           VALUES ('youpi_payment_method_v1', '{"applied":true}', CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO NOTHING`
        );
      }
    }

    const prodCopySync = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'production_copy_v1'"
    );
    if (!prodCopySync) {
      const mainRow = await db.queryOne<{ value_json: unknown }>(
        "SELECT value_json FROM site_settings WHERE key = 'main'"
      );
      if (mainRow) {
        try {
          const parsed = (
            typeof mainRow.value_json === "string"
              ? JSON.parse(mainRow.value_json)
              : mainRow.value_json
          ) as Record<string, unknown>;
          const nextSettings = {
            ...parsed,
            support_email:
              !parsed.support_email || parsed.support_email === "care@virsaghar.in"
                ? "care@virsaghar.shop"
                : parsed.support_email,
            business_address:
              typeof parsed.business_address === "string" &&
              parsed.business_address.includes("configurable")
                ? "Bareta Village, Mansa District, Punjab 151501, India"
                : parsed.business_address || "Bareta Village, Mansa District, Punjab 151501, India",
            exchange_conditions:
              typeof parsed.exchange_conditions === "string" &&
              parsed.exchange_conditions.includes("configured")
                ? DEFAULT_SITE_SETTINGS.exchange_conditions
                : parsed.exchange_conditions || DEFAULT_SITE_SETTINGS.exchange_conditions,
            policies: PRODUCTION_POLICIES,
            faqs: PRODUCTION_FAQS,
            size_chart: PRODUCTION_SIZE_CHART,
            size_chart_verified: true,
          };
          await db.execute(
            `UPDATE site_settings SET value_json = ?, updated_at = CURRENT_TIMESTAMP WHERE key = 'main'`,
            [JSON.stringify(nextSettings)]
          );
        } catch {
          // ignore malformed JSON
        }
      }

      const productCopyFixes: Array<{
        id: string;
        short_description: string;
        description?: string;
        craftsmanship_details?: string;
      }> = [
        {
          id: "prd-1",
          short_description:
            "Deep maroon base with geometric antique gold and ivory phulkari threadwork.",
          description:
            "Inspired by heirloom Bagh and Phulkari textiles of rural Punjab, the Riwayat Maroon Phulkari Jutti pairs a rich muted maroon upper with crisp geometric thread embroidery and a cushioned leather-lined interior.",
          craftsmanship_details:
            "Detailed geometric thread pattern with padded footbed and curved Punjabi jutti silhouette.",
        },
        {
          id: "prd-2",
          short_description:
            "Warm champagne ivory upper accented with antique gold tilla floral motifs.",
          craftsmanship_details:
            "Fine floral tilla motif embroidery paired with a softly padded interior footbed.",
        },
        {
          id: "prd-3",
          short_description:
            "Rich bridal crimson silk upper detailed with antique gold zardozi and seed pearls.",
        },
        {
          id: "prd-4",
          short_description:
            "Deep forest emerald velvet finished with subtle antique gold dabka motifs.",
        },
        {
          id: "prd-5",
          short_description:
            "Warm sandstone beige upper with understated ivory contrast stitching.",
        },
        {
          id: "prd-6",
          short_description:
            "Raw-silk ivory upper detailed with miniature pearls and antique gold beads.",
        },
        {
          id: "prd-7",
          short_description:
            "Muted dusty rose pink upper with botanical silk thread embroidery.",
        },
        {
          id: "prd-8",
          short_description:
            "Deep charcoal-black velvet finished with geometric antique gold zari lines.",
        },
      ];

      for (const fix of productCopyFixes) {
        await db.execute(
          `UPDATE products
           SET short_description = ?,
               description = COALESCE(?, description),
               craftsmanship_details = COALESCE(?, craftsmanship_details),
               is_demo = FALSE
           WHERE id = ?`,
          [
            fix.short_description,
            fix.description || null,
            fix.craftsmanship_details || null,
            fix.id,
          ]
        );
      }

      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('production_copy_v1', '{"applied":true}', CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO NOTHING`
      );
    }

    const prodCopySyncV2 = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'production_copy_v3'"
    );
    if (!prodCopySyncV2) {
      const mainRow = await db.queryOne<{ value_json: unknown }>(
        "SELECT value_json FROM site_settings WHERE key = 'main'"
      );
      if (mainRow) {
        try {
          const parsed = (
            typeof mainRow.value_json === "string"
              ? JSON.parse(mainRow.value_json)
              : mainRow.value_json
          ) as Record<string, unknown>;
          const nextSettings = {
            ...parsed,
            hero: {
              ...(typeof parsed.hero === "object" && parsed.hero ? parsed.hero : {}),
              origin_label: "",
              folio_caption: DEFAULT_SITE_SETTINGS.hero.folio_caption,
              folio_punjabi: DEFAULT_SITE_SETTINGS.hero.folio_punjabi,
            },
            heritage: {
              ...(typeof parsed.heritage === "object" && parsed.heritage ? parsed.heritage : {}),
              eyebrow: DEFAULT_SITE_SETTINGS.heritage.eyebrow,
              caption_left: "",
              caption_punjabi: "",
            },
            cultural_banner: {
              ...(typeof parsed.cultural_banner === "object" && parsed.cultural_banner
                ? parsed.cultural_banner
                : {}),
              eyebrow: DEFAULT_SITE_SETTINGS.cultural_banner.eyebrow,
            },
            homepage_sections: DEFAULT_SITE_SETTINGS.homepage_sections,
          };
          await db.execute(
            `UPDATE site_settings SET value_json = ?, updated_at = CURRENT_TIMESTAMP WHERE key = 'main'`,
            [JSON.stringify(nextSettings)]
          );
        } catch {
          // ignore
        }
      }

      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('production_copy_v3', '{"applied":true}', CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO NOTHING`
      );
    }

    const demoOrderRemoved = await db.queryOne(
      "SELECT key FROM site_settings WHERE key = 'remove_demo_order_v1'"
    );
    if (!demoOrderRemoved) {
      await db.execute("DELETE FROM order_items WHERE order_id = 'ord-demo-1001'");
      await db.execute("DELETE FROM order_status_history WHERE order_id = 'ord-demo-1001'");
      await db.execute("DELETE FROM payments WHERE order_id = 'ord-demo-1001'");
      await db.execute("DELETE FROM shipments WHERE order_id = 'ord-demo-1001'");
      await db.execute("DELETE FROM orders WHERE id = 'ord-demo-1001' OR order_number = 'VG-2026-1001'");
      await db.execute(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('remove_demo_order_v1', '{"removed":true}', CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO NOTHING`
      );
    }

    const existingProducts = await db.queryOne<{ cnt: number | string }>(
      "SELECT COUNT(*) as cnt FROM products"
    );
    if (Number(existingProducts?.cnt ?? 0) > 0) {
      globalForSeed.__virsaSeeded = true;
      return;
    }

    await withTransaction(async (tx) => {
      const demoCustEmail = "ananya.gill@example.com";
      const existingCust = await tx.queryOne("SELECT id FROM users WHERE email = ?", [
        demoCustEmail,
      ]);
      if (!existingCust) {
        await tx.execute(
          `INSERT INTO users (id, email, phone, full_name, password_hash, role, email_verified, is_active)
           VALUES (?, ?, ?, ?, ?, 'customer', TRUE, TRUE)
           ON CONFLICT (email) DO NOTHING`,
          [
            "usr-cust-demo",
            demoCustEmail,
            "+919815000001",
            "Ananya Gill",
            hashPassword(
            resolveSeedPassword(process.env.DEMO_CUSTOMER_PASSWORD, "VirsaCustomer@2026")
          ),
          ]
        );
        await tx.execute(
          `INSERT INTO addresses (id, user_id, label, full_name, phone, house_flat, street_locality, landmark, city, state, pin_code, is_default)
           VALUES (?, ?, 'Home', ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
           ON CONFLICT (id) DO NOTHING`,
          [
            "addr-demo-1",
            "usr-cust-demo",
            "Ananya Gill",
            "+919815000001",
            "House 42, Sector 9",
            "Madhya Marg",
            "Near Rose Garden",
            "Chandigarh",
            "Chandigarh",
            "160009",
          ]
        );
      }

      const categories = [
        {
          id: "cat-phulkari",
          slug: "phulkari-juttis",
          name: "Phulkari Juttis",
          description: "Geometric silk threadwork celebrating Punjabi textile heritage.",
          image_url: "/images/demo/cat-phulkari.jpg",
          sort_order: 1,
        },
        {
          id: "cat-embroidered",
          slug: "embroidered-juttis",
          name: "Embroidered Juttis",
          description: "Intricate tilla, zari and botanical motifs for timeless elegance.",
          image_url: "/images/demo/prod-gold-tilla.jpg",
          sort_order: 2,
        },
        {
          id: "cat-traditional",
          slug: "traditional-juttis",
          name: "Traditional Juttis",
          description: "Classic silhouettes inspired by Bareta's generational footwear legacy.",
          image_url: "/images/demo/prod-maroon-phulkari.jpg",
          sort_order: 3,
        },
        {
          id: "cat-designer",
          slug: "designer-juttis",
          name: "Designer Juttis",
          description: "Contemporary Punjabi aesthetics tailored for modern ethnic wardrobes.",
          image_url: "/images/demo/prod-midnight-zari.jpg",
          sort_order: 4,
        },
        {
          id: "cat-wedding",
          slug: "wedding-juttis",
          name: "Wedding Juttis",
          description: "Regal bridal & baraat pairs finished in zardozi, velvet and pearl accents.",
          image_url: "/images/demo/prod-crimson-bridal.jpg",
          sort_order: 5,
        },
        {
          id: "cat-everyday",
          slug: "everyday-juttis",
          name: "Everyday Juttis",
          description: "Understated tones and cushioned profiles designed for effortless daily wear.",
          image_url: "/images/demo/prod-sand-everyday.jpg",
          sort_order: 6,
        },
      ];

      for (const c of categories) {
        await tx.execute(
          `INSERT INTO categories (id, slug, name, description, image_url, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, ?, TRUE)
           ON CONFLICT (id) DO NOTHING`,
          [c.id, c.slug, c.name, c.description, c.image_url, c.sort_order]
        );
      }

      const collections = [
        {
          id: "col-festive",
          slug: "festive",
          name: "Festive Collection",
          subtitle: "Rang & Riwayat for Seasonal Celebrations",
          description:
            "Luminous gold tilla, silk threads and rich jewel tones made for Diwali, Lohri, Baisakhi and family gatherings.",
          image_url: "/images/demo/prod-emerald-velvet.jpg",
          type: "collection",
          sort_order: 1,
        },
        {
          id: "col-wedding",
          slug: "wedding",
          name: "Wedding Collection",
          subtitle: "Heirloom Silhouettes for the Big Day",
          description:
            "Bridal crimsons, champagne pearls and regal zardozi expressions crafted for Anand Karaj, Pheras and receptions.",
          image_url: "/images/demo/prod-crimson-bridal.jpg",
          type: "collection",
          sort_order: 2,
        },
        {
          id: "col-everyday",
          slug: "everyday",
          name: "Everyday Collection",
          subtitle: "Quiet Luxury for Modern Wardrobes",
          description:
            "Breathable neutrals and refined minimalist embroidery that pair seamlessly with kurtas, linen and denim.",
          image_url: "/images/demo/prod-sand-everyday.jpg",
          type: "collection",
          sort_order: 3,
        },
        {
          id: "col-heritage",
          slug: "heritage",
          name: "Heritage Collection",
          subtitle: "Rooted in Bareta, Mansa",
          description:
            "Our signature tribute to Punjab's timeless jutti artistry, bringing classic proportions into contemporary wardrobes.",
          image_url: "/images/demo/cultural-banner.jpg",
          type: "heritage",
          sort_order: 4,
        },
        {
          id: "occ-weddings",
          slug: "weddings-celebrations",
          name: "Weddings & Celebrations",
          subtitle: "Bridal & Trousseau Edit",
          description: "Curated statement juttis for brides, bridesmaids and wedding guests.",
          image_url: "/images/demo/prod-crimson-bridal.jpg",
          type: "occasion",
          sort_order: 5,
        },
        {
          id: "occ-festive",
          slug: "festive-moments",
          name: "Festive Moments",
          subtitle: "Mehndi, Sangeet & Gatherings",
          description: "Vibrant phulkari and jewel-toned velvet pairs for celebratory evenings.",
          image_url: "/images/demo/prod-emerald-velvet.jpg",
          type: "occasion",
          sort_order: 6,
        },
        {
          id: "occ-everyday",
          slug: "everyday-elegance",
          name: "Everyday Elegance",
          subtitle: "Workdays & Brunches",
          description: "Subtle sand, ivory and rose juttis made for graceful daily comfort.",
          image_url: "/images/demo/prod-sand-everyday.jpg",
          type: "occasion",
          sort_order: 7,
        },
        {
          id: "occ-special",
          slug: "special-occasions",
          name: "Special Occasions",
          subtitle: "Evening Soirées & Gifting",
          description: "Refined velvet and metallic zari pairs curated for memorable evenings.",
          image_url: "/images/demo/prod-midnight-zari.jpg",
          type: "occasion",
          sort_order: 8,
        },
      ];

      for (const col of collections) {
        await tx.execute(
          `INSERT INTO collections (id, slug, name, subtitle, description, image_url, type, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)
           ON CONFLICT (id) DO NOTHING`,
          [
            col.id,
            col.slug,
            col.name,
            col.subtitle,
            col.description,
            col.image_url,
            col.type,
            col.sort_order,
          ]
        );
      }

      const demoProducts = [
        {
          id: "prd-1",
          slug: "riwayat-maroon-phulkari-jutti",
          sku: "VG-PHU-001",
          name: "Riwayat Maroon Phulkari Jutti",
          short_description:
            "Deep maroon base with geometric antique gold and ivory phulkari threadwork.",
          description:
            "Inspired by heirloom Bagh and Phulkari textiles of rural Punjab, the Riwayat Maroon Phulkari Jutti pairs a rich muted maroon upper with crisp geometric thread embroidery and a cushioned interior footbed.",
          craftsmanship_details:
            "Detailed geometric thread pattern with padded footbed and curved Punjabi jutti silhouette.",
          material_care:
            "Store in breathable cotton bag away from moisture. Wipe gently with a soft dry cloth.",
          size_fit_notes:
            "True to standard Indian footwear sizing. Contact WhatsApp sizing support if you have a wider forefoot.",
          category_id: "cat-phulkari",
          selling_price_inr: 2890,
          original_price_inr: 3490,
          is_featured: true,
          is_bestseller: true,
          is_new_arrival: false,
          seo_title: "Riwayat Maroon Phulkari Jutti | VIRSA GHAR",
          seo_description:
            "Shop Riwayat Maroon Phulkari Jutti inspired by traditional Punjabi craftsmanship at VIRSA GHAR.",
          published_at: "2026-11-20T10:00:00Z",
          collections: ["col-festive", "col-heritage", "occ-festive"],
          colour_name: "Maroon",
          colour_hex: "#762F38",
          images: [
            { url: "/images/demo/prod-maroon-phulkari.jpg", view_type: "main", alt: "Riwayat Maroon Phulkari Jutti front 3/4 view" },
            { url: "/images/demo/cat-phulkari.jpg", view_type: "alternate", alt: "Riwayat Maroon Phulkari Jutti styled on ivory linen" },
            { url: "/images/demo/hero-editorial.jpg", view_type: "lifestyle", alt: "Riwayat Maroon Phulkari Jutti sandstone editorial view" },
            { url: "/images/demo/heritage-craft.jpg", view_type: "detail", alt: "Thread and craftsmanship inspiration detail" },
          ],
        },
        {
          id: "prd-2",
          slug: "sohna-champagne-tilla-jutti",
          sku: "VG-EMB-002",
          name: "Sohna Champagne Tilla Jutti",
          short_description:
            "Warm champagne ivory upper accented with antique gold tilla floral motifs.",
          description:
            "A luminous study in restraint, the Sohna Champagne Tilla Jutti features fine gold-toned metallic threadwork along the vamp and heel counter. Designed to move effortlessly from morning ceremonies to evening receptions.",
          craftsmanship_details:
            "Fine floral tilla motif embroidery with softly padded footbed.",
          material_care:
            "Avoid perfume or water contact directly on metallic threadwork. Store flat inside the dust pouch.",
          size_fit_notes: "Standard Indian fit across sizes 3 to 10.",
          category_id: "cat-embroidered",
          selling_price_inr: 3190,
          original_price_inr: null,
          is_featured: true,
          is_bestseller: true,
          is_new_arrival: true,
          seo_title: "Sohna Champagne Tilla Jutti | VIRSA GHAR",
          seo_description:
            "Discover Sohna Champagne Tilla Punjabi Jutti with antique gold detailing at VIRSA GHAR.",
          published_at: "2026-12-08T10:00:00Z",
          collections: ["col-wedding", "col-festive", "occ-weddings"],
          colour_name: "Golden",
          colour_hex: "#B3945D",
          images: [
            { url: "/images/demo/prod-gold-tilla.jpg", view_type: "main", alt: "Sohna Champagne Tilla Jutti studio view" },
            { url: "/images/demo/prod-ivory-pearl.jpg", view_type: "alternate", alt: "Sohna Champagne Tilla Jutti alternate top angle" },
            { url: "/images/demo/cultural-banner.jpg", view_type: "lifestyle", alt: "Sohna Champagne Tilla Jutti styled with phulkari drape" },
          ],
        },
        {
          id: "prd-3",
          slug: "mehfil-crimson-bridal-jutti",
          sku: "VG-WED-003",
          name: "Mehfil Crimson Bridal Jutti",
          short_description:
            "Rich bridal crimson silk upper detailed with antique gold zardozi and seed pearls.",
          description:
            "Created for celebrations that linger in memory, the Mehfil Crimson Bridal Jutti pairs ceremonial crimson tones with antique gold embroidery and subtle pearl highlights.",
          craftsmanship_details:
            "Multi-layered bridal embroidery with cushioned heel support for long wedding festivities.",
          material_care:
            "Keep wrapped in tissue inside the box to protect delicate pearl accents.",
          size_fit_notes: "Available in Indian sizes 3 to 10.",
          category_id: "cat-wedding",
          selling_price_inr: 3890,
          original_price_inr: 4490,
          is_featured: true,
          is_bestseller: true,
          is_new_arrival: true,
          seo_title: "Mehfil Crimson Bridal Jutti | VIRSA GHAR",
          seo_description:
            "Shop bridal crimson Punjabi juttis with zardozi and pearl styling at VIRSA GHAR.",
          published_at: "2026-12-10T10:00:00Z",
          collections: ["col-wedding", "occ-weddings", "occ-festive"],
          colour_name: "Red",
          colour_hex: "#8E2B34",
          images: [
            { url: "/images/demo/prod-crimson-bridal.jpg", view_type: "main", alt: "Mehfil Crimson Bridal Jutti 3/4 editorial view" },
            { url: "/images/demo/prod-maroon-phulkari.jpg", view_type: "alternate", alt: "Mehfil Crimson Bridal Jutti angle detail" },
          ],
        },
        {
          id: "prd-4",
          slug: "bagh-emerald-velvet-jutti",
          sku: "VG-DES-004",
          name: "Bagh Emerald Velvet Jutti",
          short_description:
            "Deep forest emerald velvet finished with subtle antique gold dabka motifs.",
          description:
            "A jewel-toned expression suited for Mehndi mornings and winter festive evenings, uniting plush emerald velvet with balanced antique gold detailing.",
          craftsmanship_details:
            "Velvet upper with interior lining and cushioned sole.",
          material_care:
            "Brush velvet lightly in one direction with a dry soft-bristle brush.",
          size_fit_notes: "True to size. Half-size up recommended for wide feet.",
          category_id: "cat-designer",
          selling_price_inr: 3290,
          original_price_inr: 3790,
          is_featured: true,
          is_bestseller: true,
          is_new_arrival: false,
          seo_title: "Bagh Emerald Velvet Jutti | VIRSA GHAR",
          seo_description:
            "Emerald velvet Punjabi juttis with antique gold motifs for Mehndi and festive wear.",
          published_at: "2026-11-28T10:00:00Z",
          collections: ["col-festive", "occ-festive", "occ-special"],
          colour_name: "Green",
          colour_hex: "#2D4F3E",
          images: [
            { url: "/images/demo/prod-emerald-velvet.jpg", view_type: "main", alt: "Bagh Emerald Velvet Jutti on cream linen" },
            { url: "/images/demo/cultural-banner.jpg", view_type: "alternate", alt: "Bagh Emerald Velvet Jutti festive styling" },
          ],
        },
        {
          id: "prd-5",
          slug: "bareta-sand-classic-jutti",
          sku: "VG-EVD-005",
          name: "Bareta Sand Classic Jutti",
          short_description:
            "Warm sandstone beige upper with understated ivory contrast stitching.",
          description:
            "Named in homage to Bareta village in Mansa, Punjab, this quiet everyday silhouette celebrates clean proportions and neutral tones made to complement daily wardrobes.",
          craftsmanship_details:
            "Minimalist tonal stitching with cushioned comfort footbed.",
          material_care:
            "Wipe with a clean damp cloth and air dry away from direct sunlight.",
          size_fit_notes: "Relaxed everyday fit in sizes 3 to 10.",
          category_id: "cat-everyday",
          selling_price_inr: 2290,
          original_price_inr: null,
          is_featured: false,
          is_bestseller: true,
          is_new_arrival: false,
          seo_title: "Bareta Sand Classic Jutti | VIRSA GHAR",
          seo_description:
            "Everyday beige and sand Punjabi juttis inspired by Bareta heritage.",
          published_at: "2026-11-15T10:00:00Z",
          collections: ["col-everyday", "col-heritage", "occ-everyday"],
          colour_name: "Beige",
          colour_hex: "#CBB89D",
          images: [
            { url: "/images/demo/prod-sand-everyday.jpg", view_type: "main", alt: "Bareta Sand Classic Jutti on sandstone" },
            { url: "/images/demo/prod-ivory-pearl.jpg", view_type: "alternate", alt: "Bareta Sand Classic Jutti side profile" },
          ],
        },
        {
          id: "prd-6",
          slug: "noor-ivory-pearl-jutti",
          sku: "VG-TRD-006",
          name: "Noor Ivory Pearl Jutti",
          short_description:
            "Raw-silk ivory upper detailed with miniature pearls and antique gold beads.",
          description:
            "Soft, luminous and timeless, the Noor Ivory Pearl Jutti brings graceful restraint to daytime weddings, Anand Karaj ceremonies and milestone celebrations.",
          craftsmanship_details:
            "Delicate pearl and gold bead placement over ivory silk-finish upper.",
          material_care: "Store separately in soft pouch; spot clean only.",
          size_fit_notes: "Standard Indian footwear sizing.",
          category_id: "cat-traditional",
          selling_price_inr: 3490,
          original_price_inr: 3990,
          is_featured: true,
          is_bestseller: true,
          is_new_arrival: true,
          seo_title: "Noor Ivory Pearl Jutti | VIRSA GHAR",
          seo_description:
            "Ivory raw-silk Punjabi juttis with pearl detailing for daytime weddings.",
          published_at: "2026-12-09T10:00:00Z",
          collections: ["col-wedding", "col-heritage", "occ-weddings"],
          colour_name: "Multicolour",
          colour_hex: "#EAE2D3",
          images: [
            { url: "/images/demo/prod-ivory-pearl.jpg", view_type: "main", alt: "Noor Ivory Pearl Jutti top studio view" },
            { url: "/images/demo/prod-gold-tilla.jpg", view_type: "alternate", alt: "Noor Ivory Pearl Jutti paired angle" },
          ],
        },
        {
          id: "prd-7",
          slug: "gulab-blush-floral-jutti",
          sku: "VG-EMB-007",
          name: "Gulab Blush Floral Jutti",
          short_description:
            "Muted dusty rose pink upper with botanical silk thread embroidery.",
          description:
            "Soft dusty rose meets delicate botanical embroidery in a romantic silhouette suited for sangeet afternoons, festive brunches and thoughtful gifting.",
          craftsmanship_details: "Botanical silk thread embroidery on muted rose base.",
          material_care: "Keep dry and store in included cotton dust bag.",
          size_fit_notes: "Standard Indian fit.",
          category_id: "cat-embroidered",
          selling_price_inr: 2790,
          original_price_inr: null,
          is_featured: false,
          is_bestseller: false,
          is_new_arrival: true,
          seo_title: "Gulab Blush Floral Jutti | VIRSA GHAR",
          seo_description:
            "Dusty rose floral embroidered Punjabi juttis at VIRSA GHAR.",
          published_at: "2026-12-11T10:00:00Z",
          collections: ["col-festive", "col-everyday", "occ-everyday", "occ-festive"],
          colour_name: "Pink",
          colour_hex: "#C9989E",
          images: [
            { url: "/images/demo/prod-blush-floral.jpg", view_type: "main", alt: "Gulab Blush Floral Jutti on cream linen" },
            { url: "/images/demo/prod-ivory-pearl.jpg", view_type: "alternate", alt: "Gulab Blush Floral Jutti alternate view" },
          ],
        },
        {
          id: "prd-8",
          slug: "raat-charcoal-zari-jutti",
          sku: "VG-DES-008",
          name: "Raat Charcoal Zari Jutti",
          short_description:
            "Deep charcoal-black velvet finished with geometric antique gold zari lines.",
          description:
            "Architectural yet rooted in tradition, the Raat Charcoal Zari Jutti pairs rich black velvet with crisp antique gold zari work for evening celebrations.",
          craftsmanship_details: "Charcoal velvet with structured geometric zari motif.",
          material_care: "Dry brush gently; keep away from moisture.",
          size_fit_notes: "Available in sizes 3 to 10.",
          category_id: "cat-designer",
          selling_price_inr: 3090,
          original_price_inr: 3590,
          is_featured: false,
          is_bestseller: false,
          is_new_arrival: true,
          seo_title: "Raat Charcoal Zari Jutti | VIRSA GHAR",
          seo_description:
            "Black velvet Punjabi juttis with antique gold zari work at VIRSA GHAR.",
          published_at: "2026-12-07T10:00:00Z",
          collections: ["col-festive", "occ-special"],
          colour_name: "Black",
          colour_hex: "#26231F",
          images: [
            { url: "/images/demo/prod-midnight-zari.jpg", view_type: "main", alt: "Raat Charcoal Zari Jutti studio shot" },
            { url: "/images/demo/prod-emerald-velvet.jpg", view_type: "alternate", alt: "Raat Charcoal Zari Jutti velvet detail" },
          ],
        },
      ];

      const sizes = ["3", "4", "5", "6", "7", "8", "9", "10"];

      for (const p of demoProducts) {
        await tx.execute(
          `INSERT INTO products (
            id, slug, sku, name, short_description, description,
            craftsmanship_details, material_care, size_fit_notes,
            category_id, selling_price_inr, original_price_inr,
            is_featured, is_bestseller, is_new_arrival, is_available, is_demo,
            seo_title, seo_description, published_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, FALSE, ?, ?, ?)
          ON CONFLICT (id) DO NOTHING`,
          [
            p.id,
            p.slug,
            p.sku,
            p.name,
            p.short_description,
            p.description,
            p.craftsmanship_details,
            p.material_care,
            p.size_fit_notes,
            p.category_id,
            p.selling_price_inr,
            p.original_price_inr,
            p.is_featured,
            p.is_bestseller,
            p.is_new_arrival,
            p.seo_title,
            p.seo_description,
            p.published_at,
          ]
        );

        for (const colId of p.collections) {
          await tx.execute(
            "INSERT INTO product_collections (product_id, collection_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
            [p.id, colId]
          );
        }

        for (let idx = 0; idx < p.images.length; idx++) {
          const img = p.images[idx];
          await tx.execute(
            `INSERT INTO product_images (id, product_id, url, alt_text, view_type, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT (id) DO NOTHING`,
            [`${p.id}-img-${idx + 1}`, p.id, img.url, img.alt, img.view_type, idx]
          );
        }

        for (let idx = 0; idx < sizes.length; idx++) {
          const sz = sizes[idx];
          let qty = ((idx + 3) % 7) + 2;
          if (p.id === "prd-1" && sz === "8") qty = 0;
          if (p.id === "prd-3" && sz === "10") qty = 0;
          if (sz === "6") qty = 8;
          if (sz === "7") qty = 3;
          if (sz === "5") qty = 4;

          await tx.execute(
            `INSERT INTO product_variants (id, product_id, colour_name, colour_hex, size, sku_variant, stock_quantity, low_stock_threshold, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, 3, TRUE)
             ON CONFLICT (id) DO NOTHING`,
            [
              `${p.id}-var-${sz}`,
              p.id,
              p.colour_name,
              p.colour_hex,
              sz,
              `${p.sku}-${p.colour_name.slice(0, 3).toUpperCase()}-${sz}`,
              qty,
            ]
          );
        }
      }

      await tx.execute(
        `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_inr, max_discount_inr, first_order_only, usage_limit, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, TRUE)
         ON CONFLICT (id) DO NOTHING`,
        [
          "cpn-welcome10",
          "WELCOME10",
          "10% off your first Virsa Ghar order (up to ₹600)",
          "percentage",
          10,
          1500,
          600,
          500,
        ]
      );

      await tx.execute(
        `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_inr, max_discount_inr, first_order_only, usage_limit, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, FALSE, ?, TRUE)
         ON CONFLICT (id) DO NOTHING`,
        [
          "cpn-virsa500",
          "VIRSA500",
          "Flat ₹500 off orders above ₹3,999",
          "fixed",
          500,
          3999,
          null,
          200,
        ]
      );
    });

    globalForSeed.__virsaSeeded = true;
  })();

  try {
    await globalForSeed.__virsaSeedPromise;
  } finally {
    globalForSeed.__virsaSeedPromise = undefined;
  }
}
