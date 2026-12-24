import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

function extractCookie(res) {
  const raw = res.headers.get("set-cookie");
  if (!raw) return "";
  return raw.split(";")[0];
}

describe("VIRSA GHAR Live E2E API & Security Suite", () => {
  it("verifies database health and integration config readiness", async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.database, "connected");
    assert.ok(data.products >= 8);
  });

  it("blocks unauthenticated and customer-role access to admin routes (401 & 403)", async () => {
    const unauth = await fetch(`${BASE}/api/admin/overview`);
    assert.equal(unauth.status, 401);

    // Log in as seeded customer
    const custLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "ananya.gill@example.com",
        password: "VirsaCustomer@2026",
      }),
    });
    assert.equal(custLogin.status, 200);
    const custCookie = extractCookie(custLogin);

    const custAdminAttempt = await fetch(`${BASE}/api/admin/overview`, {
      headers: { Cookie: custCookie },
    });
    assert.equal(custAdminAttempt.status, 403);
  });

  it("allows only Abhi and Bharat admin authentication, rejects legacy admin, and returns overview + CSV export", async () => {
    const legacyAttempt = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@virsaghar.in",
        password: "ChangeMe@Virsa2026!",
      }),
    });
    assert.equal(legacyAttempt.status, 401);

    for (const creds of [
      { email: "abhi@virsaghar.shop", password: "Abhi@virsa9" },
      { email: "bharat@virsaghar.shop", password: "Bharat@virsa7" },
    ]) {
      const adminLogin = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creds),
      });
      assert.equal(adminLogin.status, 200);
      const loginData = await adminLogin.json();
      assert.equal(loginData.user.role, "admin");
      const adminCookie = extractCookie(adminLogin);

      const ov = await fetch(`${BASE}/api/admin/overview`, {
        headers: { Cookie: adminCookie },
      });
      assert.equal(ov.status, 200);
      const ovData = await ov.json();
      assert.ok(ovData.summary);
      assert.ok(Array.isArray(ovData.lowStock));
    }

    const abhiLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "abhi@virsaghar.shop",
        password: "Abhi@virsa9",
      }),
    });
    const adminCookie = extractCookie(abhiLogin);

    const csv = await fetch(`${BASE}/api/admin/export?type=orders`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(csv.status, 200);
    const text = await csv.text();
    assert.ok(text.includes("OrderNumber,CreatedAt"));
  });

  it("supports catalog search, filtering, and coupon validation", async () => {
    const search = await fetch(`${BASE}/api/products?q=Phulkari`);
    assert.equal(search.status, 200);
    const sData = await search.json();
    assert.ok(sData.products.length >= 1);
    assert.equal(sData.products[0].slug, "riwayat-maroon-phulkari-jutti");

    const badCoupon = await fetch(`${BASE}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "VIRSA500", subtotalInr: 2000 }),
    });
    assert.equal(badCoupon.status, 400);

    const goodCoupon = await fetch(`${BASE}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "VIRSA500", subtotalInr: 4500 }),
    });
    assert.equal(goodCoupon.status, 200);
    const cData = await goodCoupon.json();
    assert.equal(cData.discountInr, 500);
  });

  it("enforces Razorpay configuration check (never simulates live payment) and handles atomic COD order + idempotency", async () => {
    const prodRes = await fetch(`${BASE}/api/products?q=Bareta`);
    const prodData = await prodRes.json();
    const prod = prodData.products[0];
    const size5 = prod.variants.find((v) => v.size === "5");
    assert.ok(size5);

    const basePayload = {
      customerName: "Harpreet Kaur",
      customerEmail: "harpreet@example.com",
      customerPhone: "+919876500001",
      shippingAddress: {
        house_flat: "14",
        street_locality: "Civil Lines",
        city: "Mansa",
        state: "Punjab",
        pin_code: "151505",
      },
      items: [{ variantId: size5.id, quantity: 1 }],
    };

    // Razorpay unconfigured -> 503
    const rpRes = await fetch(`${BASE}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...basePayload, paymentMethod: "razorpay" }),
    });
    assert.equal(rpRes.status, 503);

    // COD atomic order with idempotency key
    const idempKey = crypto.randomUUID();
    const codRes1 = await fetch(`${BASE}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...basePayload,
        paymentMethod: "cod",
        idempotencyKey: idempKey,
      }),
    });
    assert.equal(codRes1.status, 201);
    const codData1 = await codRes1.json();
    assert.ok(codData1.order.order_number.startsWith("VG-"));

    // Duplicate idempotency retry returns same order ID
    const codRes2 = await fetch(`${BASE}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...basePayload,
        paymentMethod: "cod",
        idempotencyKey: idempKey,
      }),
    });
    const codData2 = await codRes2.json();
    assert.equal(codData2.order.id, codData1.order.id);

    // Track order verification
    const trackFail = await fetch(
      `${BASE}/api/orders/track?orderNumber=${encodeURIComponent(codData1.order.order_number)}&contact=wrong@example.com`
    );
    assert.equal(trackFail.status, 404);

    const trackOk = await fetch(
      `${BASE}/api/orders/track?orderNumber=${encodeURIComponent(codData1.order.order_number)}&contact=harpreet@example.com`
    );
    assert.equal(trackOk.status, 200);
  });

  it("enforces newsletter consent and stores contact enquiries", async () => {
    const noConsent = await fetch(`${BASE}/api/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", consent: false }),
    });
    assert.equal(noConsent.status, 400);

    const withConsent = await fetch(`${BASE}/api/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", consent: true }),
    });
    assert.equal(withConsent.status, 200);

    const enq = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Jasmeet Singh",
        email: "jasmeet@example.com",
        phone: "+919800001122",
        subject: "Size Inquiry",
        message: "Checking availability for size 7.",
      }),
    });
    assert.equal(enq.status, 201);
  });

  it("collects shopper behavioral analytics and protects + serves the admin Site Analytics report", async () => {
    const unauth = await fetch(`${BASE}/api/admin/analytics`);
    assert.equal(unauth.status, 401);

    const sessionId = `test_sess_${crypto.randomUUID().slice(0, 8)}`;
    const visitorId = `test_vis_${crypto.randomUUID().slice(0, 8)}`;
    const collectRes = await fetch(`${BASE}/api/analytics/collect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        events: [
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "page_view",
            path: "/",
            device_type: "mobile",
            referrer: "instagram.com",
          },
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "click",
            path: "/",
            section: "Hero Banner",
            label: "SHOP COLLECTION",
            target_url: "/shop",
            device_type: "mobile",
          },
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "product_view",
            path: "/products/riwayat-maroon-phulkari-jutti",
            product_id: "prod_riwayat",
            product_name: "Riwayat Maroon Phulkari Jutti",
            category_slug: "phulkari-juttis",
            device_type: "mobile",
          },
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "add_to_cart",
            path: "/products/riwayat-maroon-phulkari-jutti",
            product_id: "prod_riwayat",
            product_name: "Riwayat Maroon Phulkari Jutti",
            category_slug: "phulkari-juttis",
            device_type: "mobile",
          },
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "page_leave",
            path: "/",
            duration_ms: 42000,
            scroll_pct: 80,
            device_type: "mobile",
          },
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "search",
            path: "/search",
            label: "phulkari bridal",
            metadata: { results_count: 2 },
            device_type: "mobile",
          },
          // /admin path must be stripped and never recorded in shopper analytics
          {
            visitor_id: visitorId,
            session_id: sessionId,
            event_type: "page_view",
            path: "/admin",
            device_type: "desktop",
          },
        ],
      }),
    });
    assert.equal(collectRes.status, 200);
    const collectData = await collectRes.json();
    assert.equal(collectData.ok, true);
    assert.equal(collectData.recorded, 6);

    const adminLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "abhi@virsaghar.shop",
        password: "Abhi@virsa9",
      }),
    });
    const adminCookie = extractCookie(adminLogin);

    const reportRes = await fetch(`${BASE}/api/admin/analytics?days=30`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(reportRes.status, 200);
    const report = await reportRes.json();
    assert.ok(report.kpis.uniqueVisitors >= 1);
    assert.ok(report.kpis.pageviews >= 1);
    assert.ok(report.kpis.addToCarts >= 1);
    assert.ok(report.topPages.some((p) => p.path === "/"));
    assert.ok(report.topClicks.some((c) => c.label === "SHOP COLLECTION"));
    assert.ok(
      report.mostLikedProducts.some(
        (p) => p.productName === "Riwayat Maroon Phulkari Jutti"
      )
    );
    assert.ok(report.searchDemand.some((s) => s.query === "phulkari bridal"));
    assert.ok(!report.topPages.some((p) => p.path.startsWith("/admin")));
  });
});
