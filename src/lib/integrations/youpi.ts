import crypto from "node:crypto";
import type { SiteSettings } from "@/lib/types";
import {
  buildUpiAppLinks,
  buildUpiPaymentUri,
  generateUpiQrDataUri,
  isValidUpiVpa,
} from "./upi-qr";

function getYoupiApiUrl(): string {
  const raw =
    process.env.YOUPI_PAYMENT_API_URL ||
    process.env.YOUPI_API_URL ||
    process.env.BASE_PAYMENT_API_URL ||
    "";
  return raw.trim().replace(/\/+$/, "");
}

export function isExternalYoupiConfigured(): boolean {
  return Boolean(
    getYoupiApiUrl() &&
      process.env.YOUPI_MERCHANT_ID?.trim() &&
      process.env.YOUPI_API_KEY?.trim() &&
      process.env.YOUPI_WEBHOOK_SECRET?.trim()
  );
}

export function resolveBuiltinUpiConfig(
  settings?: Pick<SiteSettings, "upi_enabled" | "upi_vpa" | "upi_payee_name" | "brand_name">
) {
  const envVpa = process.env.UPI_VPA?.trim() || "";
  const settingsVpa = settings?.upi_vpa?.trim() || "";
  const activeVpa = envVpa || settingsVpa;
  const enabled = settings ? settings.upi_enabled !== false : true;
  const payeeName =
    process.env.UPI_PAYEE_NAME?.trim() ||
    settings?.upi_payee_name?.trim() ||
    settings?.brand_name?.trim() ||
    "VIRSA GHAR";
  const valid = enabled && isValidUpiVpa(activeVpa);

  return {
    configured: valid,
    enabled,
    payeeVpa: valid ? activeVpa : "",
    payeeName,
  };
}

export function isYoupiConfigured(
  settings?: Pick<SiteSettings, "upi_enabled" | "upi_vpa" | "upi_payee_name" | "brand_name">
): boolean {
  return isExternalYoupiConfigured() || resolveBuiltinUpiConfig(settings).configured;
}

export function getYoupiConfigStatus(
  settings?: Pick<SiteSettings, "upi_enabled" | "upi_vpa" | "upi_payee_name" | "brand_name">
) {
  const external = isExternalYoupiConfigured();
  const builtin = resolveBuiltinUpiConfig(settings);
  return {
    configured: external || builtin.configured,
    provider: external
      ? ("external_youpi" as const)
      : builtin.configured
        ? ("builtin_upi" as const)
        : ("unconfigured" as const),
    hasApiUrl: Boolean(getYoupiApiUrl()),
    hasMerchantId: Boolean(process.env.YOUPI_MERCHANT_ID?.trim()),
    hasApiKey: Boolean(process.env.YOUPI_API_KEY?.trim()),
    hasWebhookSecret: Boolean(process.env.YOUPI_WEBHOOK_SECRET?.trim()),
    hasBuiltinVpa: builtin.configured,
    mode:
      process.env.YOUPI_PAYMENT_METHOD === "MANUAL_UPI" || (!external && builtin.configured)
        ? "MANUAL_UPI"
        : "UPI",
  };
}

export interface BuiltinUpiSession {
  paymentId: string;
  provider: "builtin_upi";
  payeeVpa: string;
  payeeName: string;
  amountInr: number;
  upiUri: string;
  qrDataUri: string;
  appLinks: ReturnType<typeof buildUpiAppLinks>;
  expiresAt: string;
}

export function createBuiltinUpiSession(params: {
  orderNumber: string;
  amountInr: number;
  settings?: Pick<SiteSettings, "upi_enabled" | "upi_vpa" | "upi_payee_name" | "brand_name">;
}): BuiltinUpiSession {
  const config = resolveBuiltinUpiConfig(params.settings);
  if (!config.configured) {
    throw new Error("UPI_NOT_CONFIGURED");
  }
  const paymentId = `upi_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
  const upiUri = buildUpiPaymentUri({
    payeeVpa: config.payeeVpa,
    payeeName: config.payeeName,
    amountInr: params.amountInr,
    transactionRef: params.orderNumber,
    transactionNote: `VIRSA GHAR ${params.orderNumber}`,
  });
  return {
    paymentId,
    provider: "builtin_upi",
    payeeVpa: config.payeeVpa,
    payeeName: config.payeeName,
    amountInr: params.amountInr,
    upiUri,
    qrDataUri: generateUpiQrDataUri(upiUri, 240),
    appLinks: buildUpiAppLinks(upiUri),
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  };
}

export interface YoupiCreateSessionResponse {
  paymentId: string;
  orderId: string;
  amount: string;
  amountPaise: string;
  currency: string;
  status: string;
  checkoutUrl: string;
  queuePosition?: number;
}

export async function createYoupiPaymentSession(params: {
  orderId: string;
  amountInr: number;
  returnUrl?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  metadata?: Record<string, unknown>;
  idempotencyKey?: string;
}): Promise<YoupiCreateSessionResponse> {
  const apiUrl = getYoupiApiUrl();
  const merchantId = process.env.YOUPI_MERCHANT_ID?.trim();
  const apiKey = process.env.YOUPI_API_KEY?.trim();

  if (!apiUrl || !merchantId || !apiKey) {
    throw new Error(
      "YOUPI_NOT_CONFIGURED: Set YOUPI_PAYMENT_API_URL, YOUPI_MERCHANT_ID, YOUPI_API_KEY, and YOUPI_WEBHOOK_SECRET to accept UPI payments."
    );
  }

  const method = process.env.YOUPI_PAYMENT_METHOD === "MANUAL_UPI" ? "MANUAL_UPI" : "UPI";
  const digits = (params.customerPhone || "").replace(/[^\d]/g, "");
  const phoneNumber = digits.length >= 10 ? digits.slice(-10) : digits || undefined;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Merchant-Id": merchantId,
    "X-Merchant-Key": apiKey,
  };
  if (params.idempotencyKey) {
    headers["Idempotency-Key"] = params.idempotencyKey;
  }

  const res = await fetch(`${apiUrl}/api/v1/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      orderId: params.orderId,
      amount: params.amountInr.toFixed(2),
      currency: "INR",
      method,
      ...(params.returnUrl ? { returnUrl: params.returnUrl } : {}),
      customer: {
        ...(phoneNumber ? { phoneNumber } : {}),
        ...(params.customerName ? { fullName: params.customerName } : {}),
        ...(params.customerEmail ? { email: params.customerEmail } : {}),
      },
      metadata: params.metadata || {},
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    let parsedMsg = `YouPI payment session failed (${res.status})`;
    try {
      const parsed = JSON.parse(errBody) as { message?: string; error?: string; code?: string };
      if (parsed.message || parsed.error) {
        parsedMsg = parsed.message || parsed.error || parsedMsg;
      }
    } catch {
      if (errBody) parsedMsg = `${parsedMsg}: ${errBody.slice(0, 200)}`;
    }
    throw new Error(parsedMsg);
  }

  return (await res.json()) as YoupiCreateSessionResponse;
}

export interface YoupiPaymentLookup {
  paymentId: string;
  orderId: string;
  amount: string;
  amountPaise: string;
  currency: string;
  status: string;
  settlementState?: string;
  method: string;
  completedAt?: string | null;
  verificationTag?: string;
  metadata?: Record<string, unknown>;
}

export async function getYoupiPaymentStatus(
  paymentId: string
): Promise<YoupiPaymentLookup> {
  const apiUrl = getYoupiApiUrl();
  const apiKey = process.env.YOUPI_API_KEY?.trim();

  if (!apiUrl || !apiKey) {
    throw new Error("YOUPI_NOT_CONFIGURED");
  }

  const res = await fetch(`${apiUrl}/api/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: {
      "X-Merchant-Key": apiKey,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`YouPI status lookup failed (${res.status}): ${errBody.slice(0, 200)}`);
  }

  return (await res.json()) as YoupiPaymentLookup;
}

export interface YoupiWebhookPayload {
  event: string;
  deliveryId?: string;
  timestamp?: number;
  paymentId: string;
  orderId: string;
  attemptId?: string;
  amount: string;
  amountPaise: number;
  currency: string;
  method: string;
  utr?: string;
  verificationTag?: string;
  verificationLevel?: number;
  completedAt?: string;
  metadata?: Record<string, unknown>;
  settlementState?: string;
}

function safeHexEqual(expectedHex: string, providedHex: string): boolean {
  if (!/^[0-9a-f]+$/i.test(expectedHex) || !/^[0-9a-f]+$/i.test(providedHex)) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "hex");
  const providedBuf = Buffer.from(providedHex.toLowerCase(), "hex");
  if (expectedBuf.length === 0 || expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Cryptographically verifies incoming YouPI-PG webhooks using raw unparsed request bytes.
 */
export function verifyYoupiWebhook(params: {
  rawBody: string;
  signatureHeader?: string | null;
  signatureV2Header?: string | null;
  timestampHeader?: string | null;
  deliveryIdHeader?: string | null;
  toleranceMs?: number;
}): YoupiWebhookPayload {
  const secret = process.env.YOUPI_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error("YOUPI_WEBHOOK_SECRET is not configured.");
  }

  const toleranceMs = params.toleranceMs ?? 2 * 60 * 60 * 1000; // 2 hours (covers YouPI retry schedule)

  const sigV1 = (params.signatureHeader || "").trim();
  const sigV2 = (params.signatureV2Header || "").trim();
  const tsHeader = (params.timestampHeader || "").trim();

  if (tsHeader) {
    const tsNum = Number(tsHeader);
    if (!Number.isFinite(tsNum) || Math.abs(Date.now() - tsNum) > toleranceMs) {
      throw new Error("Webhook timestamp missing or outside tolerance window.");
    }
  }

  let verified = false;
  if (sigV2.startsWith("sha256=") && tsHeader) {
    const expectedV2 = crypto
      .createHmac("sha256", secret)
      .update(`${tsHeader}.${params.rawBody}`)
      .digest("hex");
    if (safeHexEqual(expectedV2, sigV2.slice(7))) {
      verified = true;
    }
  }

  if (!verified && sigV1.startsWith("sha256=")) {
    const expectedV1 = crypto
      .createHmac("sha256", secret)
      .update(params.rawBody)
      .digest("hex");
    const expectedV1Ts = tsHeader
      ? crypto
          .createHmac("sha256", secret)
          .update(`${tsHeader}.${params.rawBody}`)
          .digest("hex")
      : "";
    const provided = sigV1.slice(7);
    if (
      safeHexEqual(expectedV1, provided) ||
      (expectedV1Ts && safeHexEqual(expectedV1Ts, provided))
    ) {
      verified = true;
    }
  }

  if (!verified) {
    throw new Error("Invalid YouPI webhook signature.");
  }

  const parsed = JSON.parse(params.rawBody) as YoupiWebhookPayload;
  if (parsed.timestamp !== undefined && parsed.timestamp !== null) {
    const bodyTs = Number(parsed.timestamp);
    if (!Number.isFinite(bodyTs) || Math.abs(Date.now() - bodyTs) > toleranceMs) {
      throw new Error("Signed payload timestamp outside tolerance window.");
    }
    if (tsHeader && String(tsHeader) !== String(parsed.timestamp)) {
      throw new Error("Timestamp header does not match signed payload.");
    }
  }

  if (
    params.deliveryIdHeader &&
    parsed.deliveryId &&
    String(params.deliveryIdHeader).trim() !== String(parsed.deliveryId).trim()
  ) {
    throw new Error("Delivery ID header mismatch.");
  }

  return parsed;
}
