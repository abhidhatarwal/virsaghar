import crypto from "crypto";
import { getDb, type DbClient } from "./db";

let schemaPromise: Promise<void> | null = null;

export async function ensureAnalyticsSchema(db?: DbClient): Promise<DbClient> {
  const client = db ?? (await getDb());
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS site_events (
          id TEXT PRIMARY KEY,
          visitor_id TEXT NOT NULL,
          session_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          path TEXT NOT NULL,
          section TEXT NOT NULL DEFAULT '',
          label TEXT NOT NULL DEFAULT '',
          target_url TEXT NOT NULL DEFAULT '',
          product_id TEXT NOT NULL DEFAULT '',
          product_name TEXT NOT NULL DEFAULT '',
          category_slug TEXT NOT NULL DEFAULT '',
          device_type TEXT NOT NULL DEFAULT 'desktop',
          screen_width INTEGER NOT NULL DEFAULT 0,
          referrer TEXT NOT NULL DEFAULT '',
          utm_source TEXT NOT NULL DEFAULT '',
          duration_ms INTEGER NOT NULL DEFAULT 0,
          scroll_pct INTEGER NOT NULL DEFAULT 0,
          metadata_json TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL
        )
      `);

      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_site_events_created ON site_events(created_at)`
      );
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_site_events_type ON site_events(event_type)`
      );
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_site_events_session ON site_events(session_id)`
      );
      await client.execute(
        `CREATE INDEX IF NOT EXISTS idx_site_events_path ON site_events(path)`
      );
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
  return client;
}

export interface IncomingAnalyticsEvent {
  visitor_id?: string;
  session_id?: string;
  event_type?: string;
  path?: string;
  section?: string;
  label?: string;
  target_url?: string;
  product_id?: string;
  product_name?: string;
  category_slug?: string;
  device_type?: string;
  screen_width?: number;
  referrer?: string;
  utm_source?: string;
  duration_ms?: number;
  scroll_pct?: number;
  metadata?: Record<string, unknown>;
}

const ALLOWED_EVENTS = new Set([
  "page_view",
  "page_leave",
  "click",
  "product_view",
  "quick_view",
  "wishlist_add",
  "wishlist_remove",
  "add_to_cart",
  "search",
  "filter",
  "checkout_start",
  "order_completed",
  "newsletter_subscribe",
  "whatsapp_click",
]);

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function cleanInt(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export async function recordAnalyticsEvents(
  rawEvents: IncomingAnalyticsEvent[],
  fallbackDevice: "mobile" | "tablet" | "desktop" = "desktop"
): Promise<number> {
  const db = await ensureAnalyticsSchema();
  const valid = rawEvents
    .filter((e) => e && ALLOWED_EVENTS.has(String(e.event_type || "")))
    .slice(0, 30);

  if (valid.length === 0) return 0;

  const nowIso = new Date().toISOString();
  let inserted = 0;

  for (const ev of valid) {
    const path = cleanStr(ev.path, 240) || "/";
    if (path.startsWith("/admin") || path.startsWith("/api")) continue;

    const visitorId = cleanStr(ev.visitor_id, 64) || "anon";
    const sessionId = cleanStr(ev.session_id, 64) || visitorId;
    const device =
      ev.device_type === "mobile" || ev.device_type === "tablet" || ev.device_type === "desktop"
        ? ev.device_type
        : fallbackDevice;

    let metaJson = "{}";
    if (ev.metadata && typeof ev.metadata === "object") {
      try {
        metaJson = JSON.stringify(ev.metadata).slice(0, 1200);
      } catch {
        metaJson = "{}";
      }
    }

    await db.execute(
      `INSERT INTO site_events (
        id, visitor_id, session_id, event_type, path, section, label, target_url,
        product_id, product_name, category_slug, device_type, screen_width,
        referrer, utm_source, duration_ms, scroll_pct, metadata_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        visitorId,
        sessionId,
        cleanStr(ev.event_type, 40),
        path,
        cleanStr(ev.section, 80),
        cleanStr(ev.label, 140),
        cleanStr(ev.target_url, 240),
        cleanStr(ev.product_id, 64),
        cleanStr(ev.product_name, 140),
        cleanStr(ev.category_slug, 80),
        device,
        cleanInt(ev.screen_width, 0, 10000),
        cleanStr(ev.referrer, 140),
        cleanStr(ev.utm_source, 80),
        cleanInt(ev.duration_ms, 0, 3600000), // cap single page dwell at 60 min
        cleanInt(ev.scroll_pct, 0, 100),
        metaJson,
        nowIso,
      ]
    );
    inserted += 1;
  }

  return inserted;
}

export interface SiteAnalyticsReport {
  rangeDays: number;
  sinceIso: string;
  kpis: {
    uniqueVisitors: number;
    sessions: number;
    pageviews: number;
    totalClicks: number;
    avgTimeOnPageSec: number;
    avgSessionDurationSec: number;
    avgScrollPct: number;
    bounceRatePct: number;
    productViews: number;
    wishlistSaves: number;
    addToCarts: number;
    checkoutsStarted: number;
    ordersCompleted: number;
    conversionRatePct: number;
    whatsappClicks: number;
  };
  funnel: {
    stage: string;
    count: number;
    pctOfVisits: number;
  }[];
  topPages: {
    path: string;
    views: number;
    avgTimeSec: number;
    totalTimeSec: number;
    avgScrollPct: number;
    clicks: number;
  }[];
  topClicks: {
    label: string;
    section: string;
    targetUrl: string;
    clicks: number;
    uniqueSessions: number;
  }[];
  sectionBreakdown: {
    section: string;
    clicks: number;
    sharePct: number;
  }[];
  mostLikedProducts: {
    productId: string;
    productName: string;
    views: number;
    quickViews: number;
    wishlists: number;
    addToCarts: number;
    orders: number;
    interestScore: number;
    cartRatePct: number;
  }[];
  styleDemand: {
    name: string;
    interactions: number;
    addToCarts: number;
  }[];
  searchDemand: {
    query: string;
    searches: number;
    avgResults: number;
  }[];
  devices: {
    device: string;
    sessions: number;
    sharePct: number;
    avgTimeSec: number;
  }[];
  trafficSources: {
    source: string;
    sessions: number;
    sharePct: number;
  }[];
  dailyTrend: {
    date: string;
    sessions: number;
    pageviews: number;
    addToCarts: number;
    orders: number;
  }[];
  hourlyActivity: {
    hourIst: number;
    label: string;
    events: number;
  }[];
  recommendations: {
    title: string;
    detail: string;
    priority: "high" | "medium" | "positive";
  }[];
}

interface RawSiteEventRow {
  visitor_id: string;
  session_id: string;
  event_type: string;
  path: string;
  section: string;
  label: string;
  target_url: string;
  product_id: string;
  product_name: string;
  category_slug: string;
  device_type: string;
  referrer: string;
  utm_source: string;
  duration_ms: number;
  scroll_pct: number;
  metadata_json: string;
  created_at: string;
}

function classifySource(referrer: string, utmSource: string): string {
  const u = utmSource.toLowerCase();
  const r = referrer.toLowerCase();
  if (u.includes("insta") || u === "ig" || r.includes("instagram.com") || r.includes("l.instagram")) {
    return "Instagram";
  }
  if (u.includes("whatsapp") || u === "wa" || r.includes("whatsapp")) {
    return "WhatsApp";
  }
  if (u.includes("facebook") || u === "fb" || r.includes("facebook.com") || r.includes("fb.com")) {
    return "Facebook";
  }
  if (u.includes("google") || r.includes("google.")) {
    return "Google Search";
  }
  if (r.includes("bing.") || r.includes("duckduckgo.") || r.includes("yahoo.")) {
    return "Search Engines";
  }
  if (utmSource) return `Campaign: ${utmSource}`;
  if (referrer) return referrer;
  return "Direct / Link";
}

function toIstParts(isoStr: string): { date: string; hour: number } {
  const ms = Date.parse(isoStr);
  if (!Number.isFinite(ms)) return { date: isoStr.slice(0, 10), hour: 12 };
  // Shift UTC ms by +05:30 (330 mins)
  const ist = new Date(ms + 330 * 60 * 1000);
  const date = ist.toISOString().slice(0, 10);
  const hour = ist.getUTCHours();
  return { date, hour };
}

export async function getSiteAnalyticsReport(rangeDays = 30): Promise<SiteAnalyticsReport> {
  const db = await ensureAnalyticsSchema();
  const safeDays = [7, 30, 90, 365].includes(rangeDays) ? rangeDays : 30;
  const sinceIso = new Date(Date.now() - safeDays * 86400 * 1000).toISOString();

  const events = await db.queryAll<RawSiteEventRow>(
    `SELECT visitor_id, session_id, event_type, path, section, label, target_url,
            product_id, product_name, category_slug, device_type, referrer, utm_source,
            duration_ms, scroll_pct, metadata_json, created_at
     FROM site_events
     WHERE created_at >= ?
     ORDER BY created_at ASC`,
    [sinceIso]
  );

  // Pull live order count in same period for ground-truth order conversion alongside tracked checkouts
  const orderRow = await db.queryOne<{ total_orders: number }>(
    `SELECT COUNT(*) as total_orders FROM orders WHERE created_at >= ? AND order_status != 'cancelled'`,
    [sinceIso]
  );
  const dbOrdersCount = Number(orderRow?.total_orders || 0);

  const visitors = new Set<string>();
  const sessionsMap = new Map<
    string,
    {
      pageviews: number;
      totalDurationMs: number;
      device: string;
      source: string;
      hasClickOrAction: boolean;
    }
  >();

  const pagesMap = new Map<
    string,
    {
      views: number;
      durationMs: number;
      durationSamples: number;
      scrollSum: number;
      scrollSamples: number;
      clicks: number;
    }
  >();

  const clicksMap = new Map<
    string,
    {
      label: string;
      section: string;
      targetUrl: string;
      clicks: number;
      sessions: Set<string>;
    }
  >();

  const sectionClicksMap = new Map<string, number>();

  const productMap = new Map<
    string,
    {
      productId: string;
      productName: string;
      views: number;
      quickViews: number;
      wishlists: number;
      addToCarts: number;
      orders: number;
    }
  >();

  const styleMap = new Map<string, { interactions: number; addToCarts: number }>();
  const searchMap = new Map<string, { searches: number; resultSum: number; samples: number }>();
  const dailyMap = new Map<
    string,
    { sessions: Set<string>; pageviews: number; addToCarts: number; orders: number }
  >();
  const hourBuckets = new Array<number>(24).fill(0);

  let pageviews = 0;
  let totalClicks = 0;
  let productViews = 0;
  let wishlistSaves = 0;
  let addToCarts = 0;
  let checkoutsStarted = 0;
  let trackedOrders = 0;
  let whatsappClicks = 0;

  let leaveDurationSum = 0;
  let leaveDurationCount = 0;
  let leaveScrollSum = 0;
  let leaveScrollCount = 0;

  const quickOrWishSessions = new Set<string>();
  const productViewSessions = new Set<string>();
  const cartSessions = new Set<string>();
  const checkoutSessions = new Set<string>();

  const ensurePage = (path: string) => {
    const cleanPath = path.split("?")[0] || "/";
    let entry = pagesMap.get(cleanPath);
    if (!entry) {
      entry = {
        views: 0,
        durationMs: 0,
        durationSamples: 0,
        scrollSum: 0,
        scrollSamples: 0,
        clicks: 0,
      };
      pagesMap.set(cleanPath, entry);
    }
    return entry;
  };

  const ensureProduct = (id: string, name: string) => {
    const key = id || name;
    if (!key) return null;
    let entry = productMap.get(key);
    if (!entry) {
      entry = {
        productId: id || key,
        productName: name || id,
        views: 0,
        quickViews: 0,
        wishlists: 0,
        addToCarts: 0,
        orders: 0,
      };
      productMap.set(key, entry);
    } else if (name && entry.productName === entry.productId) {
      entry.productName = name;
    }
    return entry;
  };

  for (const ev of events) {
    visitors.add(ev.visitor_id);

    let sess = sessionsMap.get(ev.session_id);
    if (!sess) {
      sess = {
        pageviews: 0,
        totalDurationMs: 0,
        device: ev.device_type || "desktop",
        source: classifySource(ev.referrer, ev.utm_source),
        hasClickOrAction: false,
      };
      sessionsMap.set(ev.session_id, sess);
    } else if (sess.source === "Direct / Link" && (ev.referrer || ev.utm_source)) {
      sess.source = classifySource(ev.referrer, ev.utm_source);
    }

    const { date, hour } = toIstParts(ev.created_at);
    hourBuckets[hour] = (hourBuckets[hour] || 0) + 1;

    let dayEntry = dailyMap.get(date);
    if (!dayEntry) {
      dayEntry = { sessions: new Set(), pageviews: 0, addToCarts: 0, orders: 0 };
      dailyMap.set(date, dayEntry);
    }
    dayEntry.sessions.add(ev.session_id);

    const pageEntry = ensurePage(ev.path);

    switch (ev.event_type) {
      case "page_view": {
        pageviews += 1;
        sess.pageviews += 1;
        pageEntry.views += 1;
        dayEntry.pageviews += 1;
        break;
      }
      case "page_leave": {
        const dur = Number(ev.duration_ms || 0);
        const scr = Number(ev.scroll_pct || 0);
        if (dur > 0) {
          sess.totalDurationMs += dur;
          pageEntry.durationMs += dur;
          pageEntry.durationSamples += 1;
          leaveDurationSum += dur;
          leaveDurationCount += 1;
        }
        if (scr > 0) {
          pageEntry.scrollSum += scr;
          pageEntry.scrollSamples += 1;
          leaveScrollSum += scr;
          leaveScrollCount += 1;
        }
        break;
      }
      case "click":
      case "whatsapp_click": {
        totalClicks += 1;
        sess.hasClickOrAction = true;
        pageEntry.clicks += 1;
        if (ev.event_type === "whatsapp_click") whatsappClicks += 1;

        const label = ev.label || (ev.event_type === "whatsapp_click" ? "WhatsApp Assistance" : "Button / Link");
        const section = ev.section || "General";
        const clickKey = `${section}::${label}::${ev.target_url}`;
        let cEntry = clicksMap.get(clickKey);
        if (!cEntry) {
          cEntry = {
            label,
            section,
            targetUrl: ev.target_url || "",
            clicks: 0,
            sessions: new Set(),
          };
          clicksMap.set(clickKey, cEntry);
        }
        cEntry.clicks += 1;
        cEntry.sessions.add(ev.session_id);
        sectionClicksMap.set(section, (sectionClicksMap.get(section) || 0) + 1);
        break;
      }
      case "product_view": {
        productViews += 1;
        productViewSessions.add(ev.session_id);
        sess.hasClickOrAction = true;
        const p = ensureProduct(ev.product_id, ev.product_name);
        if (p) p.views += 1;
        if (ev.category_slug) {
          const st = styleMap.get(ev.category_slug) || { interactions: 0, addToCarts: 0 };
          st.interactions += 1;
          styleMap.set(ev.category_slug, st);
        }
        break;
      }
      case "quick_view": {
        sess.hasClickOrAction = true;
        quickOrWishSessions.add(ev.session_id);
        const p = ensureProduct(ev.product_id, ev.product_name);
        if (p) p.quickViews += 1;
        break;
      }
      case "wishlist_add": {
        wishlistSaves += 1;
        sess.hasClickOrAction = true;
        quickOrWishSessions.add(ev.session_id);
        const p = ensureProduct(ev.product_id, ev.product_name);
        if (p) p.wishlists += 1;
        break;
      }
      case "add_to_cart": {
        addToCarts += 1;
        sess.hasClickOrAction = true;
        cartSessions.add(ev.session_id);
        dayEntry.addToCarts += 1;
        const p = ensureProduct(ev.product_id, ev.product_name);
        if (p) p.addToCarts += 1;
        if (ev.category_slug) {
          const st = styleMap.get(ev.category_slug) || { interactions: 0, addToCarts: 0 };
          st.addToCarts += 1;
          styleMap.set(ev.category_slug, st);
        }
        break;
      }
      case "filter": {
        sess.hasClickOrAction = true;
        const filterName = ev.label || ev.category_slug;
        if (filterName) {
          const st = styleMap.get(filterName) || { interactions: 0, addToCarts: 0 };
          st.interactions += 1;
          styleMap.set(filterName, st);
        }
        break;
      }
      case "search": {
        sess.hasClickOrAction = true;
        const q = (ev.label || "").trim().toLowerCase();
        if (q) {
          let meta: { results_count?: number } = {};
          try {
            meta = JSON.parse(ev.metadata_json || "{}");
          } catch {
            meta = {};
          }
          const sEntry = searchMap.get(q) || { searches: 0, resultSum: 0, samples: 0 };
          sEntry.searches += 1;
          if (typeof meta.results_count === "number") {
            sEntry.resultSum += meta.results_count;
            sEntry.samples += 1;
          }
          searchMap.set(q, sEntry);
        }
        break;
      }
      case "checkout_start": {
        checkoutsStarted += 1;
        checkoutSessions.add(ev.session_id);
        sess.hasClickOrAction = true;
        break;
      }
      case "order_completed": {
        trackedOrders += 1;
        dayEntry.orders += 1;
        sess.hasClickOrAction = true;
        break;
      }
      default:
        break;
    }
  }

  const totalSessions = sessionsMap.size;
  let bouncedSessions = 0;
  let sessionDurationSum = 0;
  const deviceAgg = new Map<string, { sessions: number; durationMs: number }>();
  const sourceAgg = new Map<string, number>();

  for (const s of sessionsMap.values()) {
    if (s.pageviews <= 1 && !s.hasClickOrAction && s.totalDurationMs < 10000) {
      bouncedSessions += 1;
    }
    sessionDurationSum += s.totalDurationMs;

    const d = deviceAgg.get(s.device) || { sessions: 0, durationMs: 0 };
    d.sessions += 1;
    d.durationMs += s.totalDurationMs;
    deviceAgg.set(s.device, d);

    sourceAgg.set(s.source, (sourceAgg.get(s.source) || 0) + 1);
  }

  const effectiveOrders = Math.max(trackedOrders, dbOrdersCount);
  const avgTimeOnPageSec =
    leaveDurationCount > 0 ? Math.round(leaveDurationSum / leaveDurationCount / 1000) : 0;
  const avgSessionDurationSec =
    totalSessions > 0 ? Math.round(sessionDurationSum / totalSessions / 1000) : 0;
  const avgScrollPct =
    leaveScrollCount > 0 ? Math.round(leaveScrollSum / leaveScrollCount) : 0;
  const bounceRatePct =
    totalSessions > 0 ? Number(((bouncedSessions / totalSessions) * 100).toFixed(1)) : 0;
  const conversionRatePct =
    totalSessions > 0 ? Number(((effectiveOrders / totalSessions) * 100).toFixed(2)) : 0;

  const baseVisits = Math.max(totalSessions, 1);
  const funnel = [
    { stage: "Store Visits (Sessions)", count: totalSessions, pctOfVisits: totalSessions > 0 ? 100 : 0 },
    {
      stage: "Viewed a Jutti",
      count: productViewSessions.size,
      pctOfVisits: totalSessions > 0 ? Number(((productViewSessions.size / baseVisits) * 100).toFixed(1)) : 0,
    },
    {
      stage: "Saved / Quick View",
      count: quickOrWishSessions.size,
      pctOfVisits: totalSessions > 0 ? Number(((quickOrWishSessions.size / baseVisits) * 100).toFixed(1)) : 0,
    },
    {
      stage: "Added to Bag",
      count: cartSessions.size,
      pctOfVisits: totalSessions > 0 ? Number(((cartSessions.size / baseVisits) * 100).toFixed(1)) : 0,
    },
    {
      stage: "Started Checkout",
      count: checkoutSessions.size,
      pctOfVisits: totalSessions > 0 ? Number(((checkoutSessions.size / baseVisits) * 100).toFixed(1)) : 0,
    },
    {
      stage: "Orders Completed",
      count: effectiveOrders,
      pctOfVisits: totalSessions > 0 ? Number(((effectiveOrders / baseVisits) * 100).toFixed(1)) : 0,
    },
  ];

  const topPages = Array.from(pagesMap.entries())
    .map(([path, p]) => ({
      path,
      views: p.views,
      avgTimeSec: p.durationSamples > 0 ? Math.round(p.durationMs / p.durationSamples / 1000) : 0,
      totalTimeSec: Math.round(p.durationMs / 1000),
      avgScrollPct: p.scrollSamples > 0 ? Math.round(p.scrollSum / p.scrollSamples) : 0,
      clicks: p.clicks,
    }))
    .sort((a, b) => b.totalTimeSec - a.totalTimeSec || b.views - a.views)
    .slice(0, 12);

  const topClicks = Array.from(clicksMap.values())
    .map((c) => ({
      label: c.label,
      section: c.section,
      targetUrl: c.targetUrl,
      clicks: c.clicks,
      uniqueSessions: c.sessions.size,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 15);

  const totalSectionClicks = Array.from(sectionClicksMap.values()).reduce((a, b) => a + b, 0);
  const sectionBreakdown = Array.from(sectionClicksMap.entries())
    .map(([section, clicks]) => ({
      section,
      clicks,
      sharePct:
        totalSectionClicks > 0 ? Number(((clicks / totalSectionClicks) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 10);

  const mostLikedProducts = Array.from(productMap.values())
    .map((p) => {
      const interestScore =
        p.views + p.quickViews * 2 + p.wishlists * 3 + p.addToCarts * 5;
      const totalViews = p.views + p.quickViews;
      const cartRatePct =
        totalViews > 0 ? Number(((p.addToCarts / totalViews) * 100).toFixed(1)) : 0;
      return {
        ...p,
        interestScore,
        cartRatePct,
      };
    })
    .sort((a, b) => b.interestScore - a.interestScore)
    .slice(0, 12);

  const styleDemand = Array.from(styleMap.entries())
    .map(([name, val]) => ({
      name,
      interactions: val.interactions,
      addToCarts: val.addToCarts,
    }))
    .sort((a, b) => b.interactions + b.addToCarts * 2 - (a.interactions + a.addToCarts * 2))
    .slice(0, 10);

  const searchDemand = Array.from(searchMap.entries())
    .map(([query, s]) => ({
      query,
      searches: s.searches,
      avgResults: s.samples > 0 ? Number((s.resultSum / s.samples).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.searches - a.searches)
    .slice(0, 12);

  const devices = Array.from(deviceAgg.entries())
    .map(([device, d]) => ({
      device,
      sessions: d.sessions,
      sharePct: totalSessions > 0 ? Number(((d.sessions / totalSessions) * 100).toFixed(1)) : 0,
      avgTimeSec: d.sessions > 0 ? Math.round(d.durationMs / d.sessions / 1000) : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const trafficSources = Array.from(sourceAgg.entries())
    .map(([source, sessions]) => ({
      source,
      sessions,
      sharePct: totalSessions > 0 ? Number(((sessions / totalSessions) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 8);

  const dailyTrend = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, d]) => ({
      date,
      sessions: d.sessions.size,
      pageviews: d.pageviews,
      addToCarts: d.addToCarts,
      orders: d.orders,
    }));

  const hourlyActivity = hourBuckets.map((count, hourIst) => {
    const suffix = hourIst >= 12 ? "PM" : "AM";
    const h12 = hourIst % 12 === 0 ? 12 : hourIst % 12;
    return {
      hourIst,
      label: `${h12}${suffix}`,
      events: count,
    };
  });

  // Derive plain-English business growth insights strictly from real numbers
  const recommendations: SiteAnalyticsReport["recommendations"] = [];
  if (totalSessions === 0) {
    recommendations.push({
      title: "Waiting for customer sessions",
      detail:
        "Live tracking is active across all storefront pages. Once shoppers browse, click, scroll, and add pairs to their bag, personalized conversion insights will appear here automatically.",
      priority: "medium",
    });
  } else {
    const highViewLowCart = mostLikedProducts.find(
      (p) => p.views + p.quickViews >= 5 && p.cartRatePct < 10
    );
    if (highViewLowCart) {
      recommendations.push({
        title: `Improve Bag Rate on "${highViewLowCart.productName}"`,
        detail: `Shoppers viewed it ${highViewLowCart.views + highViewLowCart.quickViews} times (${highViewLowCart.wishlists} wishlist saves), but only ${highViewLowCart.cartRatePct}% added it to bag. Check stock across popular sizes (6, 7, 8) or add close-up sole/fit photos.`,
        priority: "high",
      });
    }

    const missedSearch = searchDemand.find((s) => s.searches >= 2 && s.avgResults === 0);
    if (missedSearch) {
      recommendations.push({
        title: `Stock or tag "${missedSearch.query}"`,
        detail: `Shoppers searched for "${missedSearch.query}" ${missedSearch.searches} times with 0 matching products. Adding relevant tags or stocking this style captures existing demand.`,
        priority: "high",
      });
    }

    if (cartSessions.size > 0 && checkoutSessions.size / cartSessions.size < 0.5) {
      recommendations.push({
        title: "Reduce Bag-to-Checkout Drop-Off",
        detail: `${cartSessions.size} sessions added a pair to bag, but ${checkoutSessions.size} started checkout. Review shipping charges, COD visibility, or coupon incentives inside the cart drawer.`,
        priority: "high",
      });
    }

    const mobileDev = devices.find((d) => d.device === "mobile");
    if (mobileDev && mobileDev.sharePct >= 60) {
      recommendations.push({
        title: `Mobile-First Priority (${mobileDev.sharePct}% of Traffic)`,
        detail: `Most visitors shop on phones with ${mobileDev.avgTimeSec}s average session duration. Keep your Hero CTA and top category tiles crisp above the fold for thumb navigation.`,
        priority: "positive",
      });
    }

    if (sectionBreakdown.length > 0) {
      const topSec = sectionBreakdown[0];
      recommendations.push({
        title: `Strongest Section: ${topSec.section}`,
        detail: `${topSec.section} generates ${topSec.sharePct}% of tracked storefront clicks (${topSec.clicks} clicks). Feature best-converting bridal & phulkari launches here first.`,
        priority: "positive",
      });
    }
  }

  return {
    rangeDays: safeDays,
    sinceIso,
    kpis: {
      uniqueVisitors: visitors.size,
      sessions: totalSessions,
      pageviews,
      totalClicks,
      avgTimeOnPageSec,
      avgSessionDurationSec,
      avgScrollPct,
      bounceRatePct,
      productViews,
      wishlistSaves,
      addToCarts,
      checkoutsStarted,
      ordersCompleted: effectiveOrders,
      conversionRatePct,
      whatsappClicks,
    },
    funnel,
    topPages,
    topClicks,
    sectionBreakdown,
    mostLikedProducts,
    styleDemand,
    searchDemand,
    devices,
    trafficSources,
    dailyTrend,
    hourlyActivity,
    recommendations,
  };
}
