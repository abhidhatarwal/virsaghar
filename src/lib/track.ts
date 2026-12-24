"use client";

export type AnalyticsEventInput = {
  event_type: string;
  path: string;
  section?: string;
  label?: string;
  target_url?: string;
  product_id?: string;
  product_name?: string;
  category_slug?: string;
  duration_ms?: number;
  scroll_pct?: number;
  metadata?: Record<string, unknown>;
};

const VISITOR_KEY = "vg_analytics_vid_v1";
const SESSION_KEY = "vg_analytics_sid_v1";

type QueuedEvent = AnalyticsEventInput & {
  visitor_id: string;
  session_id: string;
  device_type: "mobile" | "tablet" | "desktop";
  screen_width: number;
  referrer: string;
  utm_source: string;
  client_ts: string;
};

let queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

export function getAnalyticsIds(): { visitorId: string; sessionId: string } {
  if (typeof window === "undefined") {
    return { visitorId: "ssr", sessionId: "ssr" };
  }
  let visitorId = "";
  let sessionId = "";
  try {
    visitorId = localStorage.getItem(VISITOR_KEY) || "";
    if (!visitorId) {
      visitorId = generateId("v");
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
    sessionId = sessionStorage.getItem(SESSION_KEY) || "";
    if (!sessionId) {
      sessionId = generateId("s");
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
  } catch {
    visitorId = visitorId || generateId("v");
    sessionId = sessionId || generateId("s");
  }
  return { visitorId, sessionId };
}

function getDeviceType(width: number): "mobile" | "tablet" | "desktop" {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

function normalizeReferrer(rawRef: string, currentOrigin: string): string {
  if (!rawRef) return "";
  try {
    const u = new URL(rawRef);
    if (u.origin === currentOrigin) return "";
    return u.hostname.replace(/^www\./, "");
  } catch {
    return rawRef.slice(0, 120);
  }
}

export function flushAnalyticsQueue(): void {
  if (typeof window === "undefined" || queue.length === 0) return;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  const batch = queue.splice(0, 25);
  const payload = JSON.stringify({ events: batch });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      const ok = navigator.sendBeacon("/api/analytics/collect", blob);
      if (ok) return;
    }
  } catch {
    // Fallback to fetch below
  }

  try {
    void fetch("/api/analytics/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Never interrupt storefront UX for telemetry errors
  }
}

function ensureLifecycleFlush(): void {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushAnalyticsQueue();
    }
  });
  window.addEventListener("pagehide", () => {
    flushAnalyticsQueue();
  });
}

export function trackEvent(input: AnalyticsEventInput, immediate = false): void {
  if (typeof window === "undefined") return;
  const currentPath = input.path || window.location.pathname || "/";
  // Never track admin dashboard or API routes inside shopper telemetry
  if (currentPath.startsWith("/admin") || currentPath.startsWith("/api")) return;

  ensureLifecycleFlush();
  const { visitorId, sessionId } = getAnalyticsIds();
  const width = window.innerWidth || 1280;
  let utmSource = "";
  try {
    const params = new URLSearchParams(window.location.search);
    utmSource = (params.get("utm_source") || params.get("ref") || "").slice(0, 80);
  } catch {
    utmSource = "";
  }

  queue.push({
    ...input,
    path: currentPath.slice(0, 240),
    visitor_id: visitorId,
    session_id: sessionId,
    device_type: getDeviceType(width),
    screen_width: width,
    referrer: normalizeReferrer(document.referrer || "", window.location.origin),
    utm_source: utmSource,
    client_ts: new Date().toISOString(),
  });

  if (immediate || queue.length >= 10) {
    flushAnalyticsQueue();
  } else if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushAnalyticsQueue();
    }, 1800);
  }
}
