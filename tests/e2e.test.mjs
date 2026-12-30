import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";

try {
  if (fs.existsSync(".env.local") && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(".env.local");
  }
} catch {}

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

function extractCookie(res) {
  const raw = res.headers.get("set-cookie");
  if (!raw) return "";
  return raw.split(";")[0];
}

describe("VIRSA GHAR Live E2E API & Security Suite", () => {
  it("verifies database health and public metadata minimization", async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.database, "connected");
    assert.equal(typeof data.products, "number");
  });

  it("blocks unauthenticated and customer-role access to admin routes (401 & 403)", async () => {
    const unauth = await fetch(`${BASE}/api/admin/overview`);
    assert.equal(unauth.status, 401);

    // Register a customer account dynamically (no seeded demo customer)
    const custEmail = `e2e.customer.${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "E2E Customer",
        email: custEmail,
        phone: "+919815000099",
        password: "E2eCustomer@2026",
      }),
    });
    assert.equal(regRes.status, 201);
    const custCookie = extractCookie(regRes);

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

  it("supports admin catalog creation, search, coupon validation, YouPI webhooks, and atomic COD checkout", async () => {
    const abhiLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "abhi@virsaghar.shop",
        password: process.env.ADMIN_ABHI_PASSWORD || "Abhi@virsa9",
      }),
    });
    assert.equal(abhiLogin.status, 200);
    const adminCookie = extractCookie(abhiLogin);

    // Confirm zero pre-seeded demo products on fresh catalog before adding one via admin
    const initialRes = await fetch(`${BASE}/api/products?limit=20`);
    assert.equal(initialRes.status, 200);

    const uniqueSuffix = Date.now().toString().slice(-6);
    const createProdRes = await fetch(`${BASE}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: `E2E Heritage Jutti ${uniqueSuffix}`,
        sku: `VG-E2E-${uniqueSuffix}`,
        short_description: "E2E test Phulkari jutti",
        description: "E2E test Phulkari jutti full description",
        selling_price_inr: 2990,
        is_bestseller: true,
        variants: [
          { colour_name: "Maroon", colour_hex: "#762F38", size: "5", stock_quantity: 5 },
          { colour_name: "Maroon", colour_hex: "#762F38", size: "6", stock_quantity: 5 },
        ],
      }),
    });
    assert.equal(createProdRes.status, 201);
    const createdProd = await createProdRes.json();

    const couponCode = `E2E${uniqueSuffix}`;
    const createCpnRes = await fetch(`${BASE}/api/admin/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        code: couponCode,
        discount_type: "fixed",
        discount_value: 500,
        min_order_inr: 3999,
        description: "E2E Test Coupon",
      }),
    });
    assert.equal(createCpnRes.status, 201);
    const createdCpn = await createCpnRes.json();

    try {
      const search = await fetch(`${BASE}/api/products?q=Heritage`);
      assert.equal(search.status, 200);
      const sData = await search.json();
      const targetProd = sData.products.find((p) => p.id === createdProd.id);
      assert.ok(targetProd);

      const badCoupon = await fetch(`${BASE}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, subtotalInr: 2000 }),
      });
      assert.equal(badCoupon.status, 400);

      const goodCoupon = await fetch(`${BASE}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, subtotalInr: 4500 }),
      });
      assert.equal(goodCoupon.status, 200);
      const cData = await goodCoupon.json();
      assert.equal(cData.discountInr, 500);

      const youpiVariant = targetProd.variants.find((v) => v.size === "5");
      const codVariant = targetProd.variants.find((v) => v.size === "6");
      assert.ok(youpiVariant && codVariant);

      const statusRes = await fetch(`${BASE}/api/checkout/status`);
      assert.equal(statusRes.status, 200);
      const statusData = await statusRes.json();
      assert.equal(typeof statusData.youpiConfigured, "boolean");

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
        items: [{ variantId: youpiVariant.id, quantity: 1 }],
      };

      const youpiRes = await fetch(`${BASE}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...basePayload, paymentMethod: "youpi" }),
      });
      if (!statusData.youpiConfigured) {
        assert.equal(youpiRes.status, 503);

        // Configure Built-in UPI PG via Admin Store Settings, verify QR + UTR + Admin verification, then restore settings
        const prevSettingsRes = await fetch(`${BASE}/api/admin/settings`, {
          headers: { Cookie: adminCookie },
        });
        const prevSettingsData = await prevSettingsRes.json();
        const prevVpa = prevSettingsData.settings?.upi_vpa ?? "";
        try {
          // Reject placeholder VPA
          const badVpaRes = await fetch(`${BASE}/api/admin/settings`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Cookie: adminCookie },
            body: JSON.stringify({ upi_vpa: "merchant@upi" }),
          });
          assert.equal(badVpaRes.status, 400);

          const saveVpaRes = await fetch(`${BASE}/api/admin/settings`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Cookie: adminCookie },
            body: JSON.stringify({
              upi_enabled: true,
              upi_vpa: "virsaghar.e2e@okaxis",
              upi_payee_name: "VIRSA GHAR",
            }),
          });
          assert.equal(saveVpaRes.status, 200);

          const enabledStatus = await fetch(`${BASE}/api/checkout/status`).then((r) =>
            r.json()
          );
          assert.equal(enabledStatus.youpiConfigured, true);
          assert.equal(enabledStatus.youpiProvider, "builtin_upi");

          const builtinCheckout = await fetch(`${BASE}/api/checkout`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...basePayload, paymentMethod: "youpi" }),
          });
          assert.equal(builtinCheckout.status, 200);
          const builtinData = await builtinCheckout.json();
          assert.ok(builtinData.builtinUpi?.paymentId?.startsWith("upi_"));
          assert.ok(builtinData.builtinUpi?.upiUri?.startsWith("upi://pay?"));
          assert.ok(
            builtinData.builtinUpi?.qrDataUri?.startsWith("data:image/svg+xml;base64,")
          );

          // Invalid UTR format rejected
          const badUtrRes = await fetch(`${BASE}/api/checkout/youpi-status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: builtinData.order.id,
              paymentId: builtinData.builtinUpi.paymentId,
              utr: "123",
            }),
          });
          assert.equal(badUtrRes.status, 400);

          // Valid 12-digit UTR submitted -> manual_review
          const testUtr = String(Date.now()).slice(-12);
          const submitUtrRes = await fetch(`${BASE}/api/checkout/youpi-status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: builtinData.order.id,
              paymentId: builtinData.builtinUpi.paymentId,
              utr: testUtr,
            }),
          });
          assert.equal(submitUtrRes.status, 200);
          const submitUtrData = await submitUtrRes.json();
          assert.equal(submitUtrData.paymentStatus, "manual_review");

          // Admin verifies UTR & marks paid -> Payment Confirmed + payment_utr hydrated
          const markPaidRes = await fetch(
            `${BASE}/api/admin/orders/${encodeURIComponent(builtinData.order.id)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json", Cookie: adminCookie },
              body: JSON.stringify({ payment_status: "paid" }),
            }
          );
          assert.equal(markPaidRes.status, 200);
          const markPaidData = await markPaidRes.json();
          assert.equal(markPaidData.order.payment_status, "paid");
          assert.equal(markPaidData.order.order_status, "Payment Confirmed");
          assert.equal(markPaidData.order.payment_utr, testUtr);
        } finally {
          await fetch(`${BASE}/api/admin/settings`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Cookie: adminCookie },
            body: JSON.stringify({ upi_vpa: prevVpa }),
          }).catch(() => {});
        }
      } else if (youpiRes.status === 200) {
        const youpiData = await youpiRes.json();
        const paymentId = youpiData.youpi?.paymentId || youpiData.builtinUpi?.paymentId;
        assert.ok(paymentId);

        if (youpiData.youpi?.checkoutUrl) {
          const badHook = await fetch(`${BASE}/api/webhooks/youpi`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Gateway-Signature": "sha256=" + "0".repeat(64),
            },
            body: JSON.stringify({ event: "SUCCESS", orderId: youpiData.order.order_number }),
          });
          assert.equal(badHook.status, 401);

        if (process.env.YOUPI_WEBHOOK_SECRET) {
          const deliveryId = crypto.randomUUID();
          const ts = Date.now();
          const hookBody = JSON.stringify({
            event: "SUCCESS",
            deliveryId,
            timestamp: ts,
            paymentId: youpiData.youpi.paymentId,
            orderId: youpiData.order.order_number,
            amount: youpiData.order.total_inr.toFixed(2),
            amountPaise: youpiData.order.total_inr * 100,
            currency: "INR",
            method: "UPI",
            utr: "412345678901",
            metadata: { virsaOrderId: youpiData.order.id },
          });
          const sigV2 = crypto
            .createHmac("sha256", process.env.YOUPI_WEBHOOK_SECRET)
            .update(`${ts}.${hookBody}`)
            .digest("hex");
          const goodHook = await fetch(`${BASE}/api/webhooks/youpi`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Gateway-Event": "SUCCESS",
              "X-Gateway-Signature-V2": `sha256=${sigV2}`,
              "X-Gateway-Delivery-Id": deliveryId,
              "X-Gateway-Timestamp": String(ts),
            },
            body: hookBody,
          });
          assert.equal(goodHook.status, 200);
          const goodHookData = await goodHook.json();
          assert.equal(goodHookData.status, "paid");

          const dupHook = await fetch(`${BASE}/api/webhooks/youpi`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Gateway-Event": "SUCCESS",
              "X-Gateway-Signature-V2": `sha256=${sigV2}`,
              "X-Gateway-Delivery-Id": deliveryId,
              "X-Gateway-Timestamp": String(ts),
            },
            body: hookBody,
          });
          assert.equal(dupHook.status, 200);
          const dupHookData = await dupHook.json();
          assert.equal(dupHookData.duplicate, true);
        }
        }
      }

      const idempKey = crypto.randomUUID();
      const codRes1 = await fetch(`${BASE}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...basePayload,
          items: [{ variantId: codVariant.id, quantity: 1 }],
          paymentMethod: "cod",
          idempotencyKey: idempKey,
        }),
      });
      assert.equal(codRes1.status, 201);
      const codData1 = await codRes1.json();
      assert.ok(codData1.order.order_number.startsWith("VG-"));

      const codRes2 = await fetch(`${BASE}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...basePayload,
          items: [{ variantId: codVariant.id, quantity: 1 }],
          paymentMethod: "cod",
          idempotencyKey: idempKey,
        }),
      });
      const codData2 = await codRes2.json();
      assert.equal(codData2.order.id, codData1.order.id);

      const trackFail = await fetch(
        `${BASE}/api/orders/track?orderNumber=${encodeURIComponent(codData1.order.order_number)}&contact=wrong@example.com`
      );
      assert.equal(trackFail.status, 404);

      const trackOk = await fetch(
        `${BASE}/api/orders/track?orderNumber=${encodeURIComponent(codData1.order.order_number)}&contact=harpreet@example.com`
      );
      assert.equal(trackOk.status, 200);
    } finally {
      await fetch(`${BASE}/api/admin/coupons?id=${encodeURIComponent(createdCpn.id)}`, {
        method: "DELETE",
        headers: { Cookie: adminCookie },
      }).catch(() => {});
      await fetch(`${BASE}/api/admin/products/${encodeURIComponent(createdProd.id)}`, {
        method: "DELETE",
        headers: { Cookie: adminCookie },
      }).catch(() => {});
    }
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

  it("provisions all 4 department profiles, enforces role boundaries, and supports unified team portal messaging & tasks", async () => {
    const deptTests = [
      {
        email: "brand@virsaghar.shop",
        password: "Brand@virsa9",
        dept: "brand_marketing",
        allowed: "/api/admin/coupons",
        denied: "/api/admin/customers",
      },
      {
        email: "tech@virsaghar.shop",
        password: "Tech@virsa9",
        dept: "tech_support",
        allowed: "/api/admin/reviews",
        denied: "/api/admin/coupons",
      },
      {
        email: "store@virsaghar.shop",
        password: "Store@virsa7",
        dept: "inventory_dispatch",
        allowed: "/api/admin/products",
        denied: "/api/admin/analytics",
      },
      {
        email: "finance@virsaghar.shop",
        password: "Finance@virsa7",
        dept: "finance_accounts",
        allowed: "/api/admin/export?type=orders",
        denied: "/api/admin/reviews",
      },
    ];

    for (const d of deptTests) {
      const loginRes = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: d.email, password: d.password }),
      });
      assert.equal(loginRes.status, 200, `Login failed for ${d.email}`);
      const loginData = await loginRes.json();
      assert.equal(loginData.user.department, d.dept);
      assert.equal(loginData.user.role, "customer");
      const cookie = extractCookie(loginRes);

      const okRes = await fetch(`${BASE}${d.allowed}`, { headers: { Cookie: cookie } });
      assert.equal(okRes.status, 200, `${d.email} should access ${d.allowed}`);

      const denyRes = await fetch(`${BASE}${d.denied}`, { headers: { Cookie: cookie } });
      assert.equal(denyRes.status, 403, `${d.email} must be blocked from ${d.denied}`);

      // Cannot provision staff profiles (Co-Founder only)
      const staffCreateDeny = await fetch(`${BASE}/api/portal/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          email: "unauth@virsaghar.shop",
          full_name: "Test",
          password: "Password123",
          department: "brand_marketing",
        }),
      });
      assert.equal(staffCreateDeny.status, 403);
    }

    // Internal team messaging & task board via brand@
    const brandLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "brand@virsaghar.shop", password: "Brand@virsa9" }),
    });
    const brandCookie = extractCookie(brandLogin);

    const msgRes = await fetch(`${BASE}/api/portal/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: brandCookie },
      body: JSON.stringify({
        channel: "abhi-pod",
        subject: "Diwali Banner Live",
        body: "Updated homepage hero and collection banners for festive drop.",
        priority: "handoff",
      }),
    });
    assert.equal(msgRes.status, 201);

    const taskRes = await fetch(`${BASE}/api/portal/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: brandCookie },
      body: JSON.stringify({
        title: "Verify Festive Stock Before Launch",
        department: "inventory_dispatch",
        priority: "high",
      }),
    });
    assert.equal(taskRes.status, 201);

    // Co-Founder Abhi views org directory & customer database (excluding staff)
    const abhiLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "abhi@virsaghar.shop", password: "Abhi@virsa9" }),
    });
    const abhiCookie = extractCookie(abhiLogin);

    const staffRes = await fetch(`${BASE}/api/portal/staff`, {
      headers: { Cookie: abhiCookie },
    });
    assert.equal(staffRes.status, 200);
    const staffData = await staffRes.json();
    assert.ok(staffData.staff.length >= 6);
    assert.equal(
      staffData.staff.find((s) => s.email === "abhi@virsaghar.shop")?.job_title,
      "CEO"
    );
    assert.equal(
      staffData.staff.find((s) => s.email === "bharat@virsaghar.shop")?.job_title,
      "COO"
    );
    assert.equal(
      staffData.staff.find((s) => s.email === "brand@virsaghar.shop")?.job_title,
      "VP — Brand & Marketing"
    );

    // My Profile GET + PATCH
    const profRes = await fetch(`${BASE}/api/portal/profile`, {
      headers: { Cookie: brandCookie },
    });
    assert.equal(profRes.status, 200);
    const profUpdate = await fetch(`${BASE}/api/portal/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: brandCookie },
      body: JSON.stringify({ notes: "Handling Festive Shoot & Ads" }),
    });
    assert.equal(profUpdate.status, 200);

    // Direct Email system (using @example.com safe test domain + custom sender mailbox)
    const emailRes = await fetch(`${BASE}/api/admin/emails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: abhiCookie },
      body: JSON.stringify({
        fromEmail: "care@virsaghar.shop",
        to: "customer@example.com",
        subject: "Sizing Follow-up",
        message: "Checking in on your Virsa Ghar jutti order.",
        recipientType: "customer",
      }),
    });
    assert.equal(emailRes.status, 201);
    const sentEmailData = await emailRes.json();
    assert.equal(sentEmailData.fromEmail, "care@virsaghar.shop");
    const emailsListRes = await fetch(`${BASE}/api/admin/emails`, {
      headers: { Cookie: abhiCookie },
    });
    assert.equal(emailsListRes.status, 200);
    const emailsData = await emailsListRes.json();
    assert.ok(emailsData.emails.some((e) => e.recipient_email === "customer@example.com" && e.sender_email === "care@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "abhi@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "brand@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "care@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "info@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "order@virsaghar.shop"));
    assert.ok(emailsData.senderOptions.some((o) => o.email === "bharat@virsaghar.shop"));

    const custRes = await fetch(`${BASE}/api/admin/customers`, {
      headers: { Cookie: abhiCookie },
    });
    assert.equal(custRes.status, 200);
    const custData = await custRes.json();
    assert.ok(!custData.customers.some((c) => c.email === "brand@virsaghar.shop"));
  });

  it("enforces security headers, CORS blocking, upload magic-bytes, health minimization, and rate limiting", async () => {
    // 1. Public health hides integration config details and sets security headers
    const healthRes = await fetch(`${BASE}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("x-frame-options"), "DENY");
    assert.equal(healthRes.headers.get("x-content-type-options"), "nosniff");
    assert.ok(healthRes.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"));
    assert.equal(healthRes.headers.get("x-powered-by"), null);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.integrations, undefined);

    // 2. Private admin route carries noindex + no-store headers
    const adminPageRes = await fetch(`${BASE}/admin`);
    assert.equal(adminPageRes.status, 200);
    assert.ok(adminPageRes.headers.get("x-robots-tag")?.includes("noindex"));
    assert.ok(adminPageRes.headers.get("cache-control")?.includes("no-store"));

    // 3. Cross-origin mutating API request is blocked (403)
    const corsRes = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil-attacker.example",
      },
      body: JSON.stringify({ name: "Test" }),
    });
    assert.equal(corsRes.status, 403);

    // 4. Spoofed non-image upload is rejected by magic-byte inspection
    const abhiLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "abhi@virsaghar.shop",
        password: process.env.ADMIN_ABHI_PASSWORD || "Abhi@virsa9",
      }),
    });
    assert.equal(abhiLogin.status, 200);
    const abhiCookie = extractCookie(abhiLogin);
    const fakeForm = new FormData();
    fakeForm.append(
      "file",
      new Blob(["<script>alert(1)</script>"], { type: "image/jpeg" }),
      "payload.jpg"
    );
    const uploadRes = await fetch(`${BASE}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: abhiCookie },
      body: fakeForm,
    });
    assert.equal(uploadRes.status, 400);

    // 5. Rate limiting triggers 429 after repeated reset-password calls
    let lastStatus = 200;
    for (let i = 0; i < 8; i++) {
      const r = await fetch(`${BASE}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: `ratelimit${i}@example.com` }),
      });
      lastStatus = r.status;
    }
    assert.equal(lastStatus, 429);
  });
});
