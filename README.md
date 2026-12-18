# VIRSA GHAR (ਵਿਰਸਾ ਘਰ) — D2C Punjabi Jutti E-Commerce Platform

**Tagline:** A Legacy in Every Step.  
**Origin:** Bareta Village, Mansa, Punjab, India  
**Architecture:** Next.js 15 (App Router, TypeScript) · Tailwind CSS · SQLite (`node:sqlite`) + PostgreSQL/Supabase Schema Ready

---

## 1. Quick Start (Local Development)

```bash
cd /Users/abhishekdhatarwal/Documents/Apps/virsa-ghar
cp .env.example .env.local
npm install
npm run dev
```

Visit `http://localhost:3000`.

---

## 2. Admin Setup & Demo Accounts

On first startup, the relational database (`./data/virsaghar.db`) automatically seeds:

- **Admin Accounts (Only 2 active):**
  - `abhi@virsaghar.shop` / `Abhi@virsa9`
  - `bharat@virsaghar.shop` / `Bharat@virsa7`
  *(Optionally override via `ADMIN_ABHI_PASSWORD` / `ADMIN_BHARAT_PASSWORD`.)*
- **Demo Customer Account:** `ananya.gill@example.com` / `VirsaCustomer@2026`
- **Demo Order Tracking Preview:** Order ID `VG-2026-1001` with email `ananya.gill@example.com`
- **Demo Products:** 8 seeded Punjabi jutti SKUs (`is_demo = 1`) with replaceable placeholder photography in `public/images/demo/`. Replace with verified studio photography and workshop specifications before launch.

Admin console route: **`/admin`** (protected by signed HTTP-only session cookies and server-side RBAC checks).

---

## 3. Environment Variable Checklist

Copy `.env.example` to `.env.local` and configure:

| Variable | Purpose | Required for Launch |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical SEO & sitemap domain | Yes |
| `AUTH_SECRET` | 32+ byte secret for HMAC session signing | Yes |
| `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` | Initial admin bootstrap credentials | Yes |
| `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` | Server-side Razorpay order & signature verification | Yes (for online payments) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Client Razorpay Checkout modal key | Yes (for online payments) |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook signature verification | Recommended |
| `SHIPROCKET_EMAIL` & `SHIPROCKET_PASSWORD` | Live Shiprocket AWB & courier tracking | Optional |
| `RESEND_API_KEY` & `EMAIL_FROM` | Transactional order/shipping emails | Recommended |
| `WHATSAPP_API_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` | Automated WhatsApp order updates | Optional |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` / `NEXT_PUBLIC_META_PIXEL_ID` | Consent-gated analytics | Optional |

> **Security Note:** Never expose `RAZORPAY_KEY_SECRET`, `AUTH_SECRET`, or `SHIPROCKET_PASSWORD` with a `NEXT_PUBLIC_` prefix.

---

## 4. Database & Cloud Migration (Supabase / PostgreSQL)

- Local mode runs zero-config ACID SQLite via Node 22 built-in `node:sqlite`.
- Complete PostgreSQL/Supabase relational DDL is provided at [`supabase/schema.sql`](./supabase/schema.sql).

---

## 5. Pre-Launch Checklist

1. Replace all 8 demo products and demo imagery (`public/images/demo/`) with verified photography and accurate SKU sourcing/material descriptions.
2. Verify exact foot-length centimetre measurements in **Admin → CMS & Store Settings** and mark `size_chart_verified = true` before publishing sizing commitments.
3. Configure live **Razorpay** credentials in `.env.local` and run a test ₹1 transaction.
4. Configure **Shiprocket** and **Resend** credentials and verify email/tracking delivery.
5. Update **Shipping, Return & Exchange, Refund, Cancellation, Privacy, and Terms** policies plus verified business address & GSTIN (if applicable) in `/admin`.
6. Set `AUTH_SECRET` to a strong random value and change the default admin password.
7. Run `npm run build` and `npm test`.
