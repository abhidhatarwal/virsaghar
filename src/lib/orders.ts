import crypto from "node:crypto";
import { getDb, withTransaction, type DbClient } from "./db";
import { getSiteSettings } from "./settings";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  ShippingAddressSnapshot,
} from "./types";

export interface CartLineInput {
  variantId: string;
  quantity: number;
}

export interface CouponValidationResult {
  valid: boolean;
  code?: string;
  discountInr: number;
  message: string;
}

export async function validateAndComputeCoupon(params: {
  code: string;
  subtotalInr: number;
  userId?: string | null;
  customerEmail?: string | null;
  productIds?: string[];
  tx?: DbClient;
}): Promise<CouponValidationResult> {
  const db = params.tx || (await getDb());
  const cleanCode = params.code.trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, discountInr: 0, message: "Please enter a coupon code." };
  }

  const coupon = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = TRUE",
    [cleanCode]
  );

  if (!coupon) {
    return { valid: false, discountInr: 0, message: "Invalid or inactive coupon code." };
  }

  if (coupon.expires_at && new Date(String(coupon.expires_at)) < new Date()) {
    return { valid: false, discountInr: 0, message: "This coupon has expired." };
  }

  if (
    coupon.usage_limit !== null &&
    Number(coupon.used_count) >= Number(coupon.usage_limit)
  ) {
    return {
      valid: false,
      discountInr: 0,
      message: "This coupon has reached its usage limit.",
    };
  }

  if (params.subtotalInr < Number(coupon.min_order_inr)) {
    return {
      valid: false,
      discountInr: 0,
      message: `Minimum order of ₹${Number(coupon.min_order_inr).toLocaleString("en-IN")} required for ${cleanCode}.`,
    };
  }

  if (coupon.first_order_only && (params.userId || params.customerEmail)) {
    const existing = await db.queryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) as cnt FROM orders
       WHERE (user_id = ? OR LOWER(customer_email) = LOWER(?))
       AND order_status != 'Cancelled'`,
      [params.userId || "", params.customerEmail || ""]
    );
    if (Number(existing?.cnt ?? 0) > 0) {
      return {
        valid: false,
        discountInr: 0,
        message: `${cleanCode} is valid on first orders only.`,
      };
    }
  }

  if (
    coupon.product_id &&
    params.productIds &&
    !params.productIds.includes(String(coupon.product_id))
  ) {
    return {
      valid: false,
      discountInr: 0,
      message: `${cleanCode} applies to a specific product not in your bag.`,
    };
  }

  if (
    coupon.collection_id &&
    params.productIds &&
    params.productIds.length > 0
  ) {
    const placeholders = params.productIds.map(() => "?").join(",");
    const match = await db.queryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) as cnt FROM product_collections WHERE collection_id = ? AND product_id IN (${placeholders})`,
      [String(coupon.collection_id), ...params.productIds]
    );
    if (Number(match?.cnt ?? 0) === 0) {
      return {
        valid: false,
        discountInr: 0,
        message: `${cleanCode} applies to a specific collection not in your bag.`,
      };
    }
  }

  let discountInr = 0;
  if (coupon.discount_type === "percentage") {
    discountInr = Math.round(
      (params.subtotalInr * Number(coupon.discount_value)) / 100
    );
    if (coupon.max_discount_inr !== null) {
      discountInr = Math.min(discountInr, Number(coupon.max_discount_inr));
    }
  } else {
    discountInr = Number(coupon.discount_value);
  }

  discountInr = Math.min(discountInr, params.subtotalInr);

  return {
    valid: true,
    code: cleanCode,
    discountInr,
    message: `Coupon ${cleanCode} applied — you save ₹${discountInr.toLocaleString("en-IN")}.`,
  };
}

export async function calculateShippingInr(params: {
  subtotalAfterDiscount: number;
  deliveryMethod: "standard" | "express" | "cod";
}): Promise<number> {
  const settings = await getSiteSettings();
  if (params.deliveryMethod === "express") {
    return settings.express_shipping_inr;
  }

  let base = settings.standard_shipping_inr;
  if (
    settings.free_shipping_threshold_inr !== null &&
    params.subtotalAfterDiscount >= settings.free_shipping_threshold_inr
  ) {
    base = 0;
  }

  if (params.deliveryMethod === "cod") {
    return base + settings.cod_fee_inr;
  }
  return base;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(100000, 999999);
  return `VG-${year}-${rand}`;
}

export async function createOrderAtomic(params: {
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddressSnapshot;
  billingAddress: ShippingAddressSnapshot | null;
  deliveryMethod: "standard" | "express" | "cod";
  paymentMethod: "youpi" | "cod";
  items: CartLineInput[];
  couponCode?: string | null;
  giftMessage?: string | null;
  giftPackaging?: boolean;
  idempotencyKey?: string;
}): Promise<Order> {
  const settings = await getSiteSettings();
  if (params.paymentMethod === "cod" && !settings.cod_enabled) {
    throw new Error("Cash on Delivery is currently disabled.");
  }

  if (!params.items || params.items.length === 0) {
    throw new Error("Your shopping bag is empty.");
  }

  return withTransaction(async (tx) => {
    if (params.idempotencyKey) {
      const existing = await tx.queryOne<Record<string, unknown>>(
        "SELECT * FROM orders WHERE idempotency_key = ?",
        [params.idempotencyKey]
      );
      if (existing) {
        return hydrateOrder(existing, tx);
      }
    }

    let subtotalInr = 0;
    const resolvedItems: {
      productId: string;
      variantId: string;
      productName: string;
      productSlug: string;
      colourName: string;
      size: string;
      unitPriceInr: number;
      quantity: number;
      lineTotalInr: number;
      imageUrl: string;
    }[] = [];

    for (const line of params.items) {
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20) {
        throw new Error("Invalid item quantity.");
      }

      const row = await tx.queryOne<Record<string, unknown>>(
        `SELECT pv.id as variant_id, pv.product_id, pv.colour_name, pv.size, pv.stock_quantity, pv.is_active as var_active,
                p.name as product_name, p.slug as product_slug, p.selling_price_inr, p.is_available,
                (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1) as image_url
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         WHERE pv.id = ?`,
        [line.variantId]
      );

      if (!row || !row.is_available || !row.var_active) {
        throw new Error("One of the selected items is no longer available.");
      }

      const available = Number(row.stock_quantity);
      if (available < line.quantity) {
        throw new Error(
          `Insufficient stock for ${String(row.product_name)} (Size ${String(row.size)}). Only ${available} pair(s) remaining.`
        );
      }

      const updateRes = await tx.execute(
        `UPDATE product_variants
         SET stock_quantity = stock_quantity - ?
         WHERE id = ? AND stock_quantity >= ?`,
        [line.quantity, line.variantId, line.quantity]
      );

      if (updateRes.changes === 0) {
        throw new Error(
          `Inventory changed during checkout for ${String(row.product_name)} (Size ${String(row.size)}).`
        );
      }

      const unitPrice = Number(row.selling_price_inr);
      const lineTotal = unitPrice * line.quantity;
      subtotalInr += lineTotal;

      resolvedItems.push({
        productId: String(row.product_id),
        variantId: String(row.variant_id),
        productName: String(row.product_name),
        productSlug: String(row.product_slug),
        colourName: String(row.colour_name),
        size: String(row.size),
        unitPriceInr: unitPrice,
        quantity: line.quantity,
        lineTotalInr: lineTotal,
        imageUrl: row.image_url
          ? String(row.image_url)
          : "/images/demo/prod-maroon-phulkari.jpg",
      });
    }

    let discountInr = 0;
    let appliedCode: string | null = null;
    if (params.couponCode && params.couponCode.trim()) {
      const couponRes = await validateAndComputeCoupon({
        code: params.couponCode,
        subtotalInr,
        userId: params.userId,
        customerEmail: params.customerEmail,
        productIds: resolvedItems.map((i) => i.productId),
        tx,
      });
      if (!couponRes.valid) {
        throw new Error(couponRes.message);
      }
      discountInr = couponRes.discountInr;
      appliedCode = couponRes.code || null;

      if (appliedCode) {
        await tx.execute(
          "UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?",
          [appliedCode]
        );
      }
    }

    const shippingInr = await calculateShippingInr({
      subtotalAfterDiscount: Math.max(0, subtotalInr - discountInr),
      deliveryMethod: params.deliveryMethod,
    });

    const totalInr = Math.max(0, subtotalInr - discountInr + shippingInr);
    const orderId = crypto.randomUUID();
    const orderNumber = generateOrderNumber();

    await tx.execute(
      `INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_email, customer_phone,
        shipping_address_json, billing_address_json, delivery_method, payment_method,
        payment_status, order_status, subtotal_inr, discount_inr, shipping_inr, total_inr,
        coupon_code, gift_message, gift_packaging, idempotency_key
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'Order Placed', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderNumber,
        params.userId,
        params.customerName,
        params.customerEmail,
        params.customerPhone,
        JSON.stringify(params.shippingAddress),
        params.billingAddress ? JSON.stringify(params.billingAddress) : null,
        params.deliveryMethod,
        params.paymentMethod,
        subtotalInr,
        discountInr,
        shippingInr,
        totalInr,
        appliedCode,
        params.giftMessage || null,
        Boolean(params.giftPackaging),
        params.idempotencyKey || null,
      ]
    );

    for (const item of resolvedItems) {
      await tx.execute(
        `INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_name, product_slug,
          colour_name, size, unit_price_inr, quantity, line_total_inr, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          orderId,
          item.productId,
          item.variantId,
          item.productName,
          item.productSlug,
          item.colourName,
          item.size,
          item.unitPriceInr,
          item.quantity,
          item.lineTotalInr,
          item.imageUrl,
        ]
      );
    }

    await tx.execute(
      `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
       VALUES (?, ?, 'Order Placed', ?, 'system')`,
      [
        crypto.randomUUID(),
        orderId,
        params.paymentMethod === "cod"
          ? "Cash on Delivery order placed."
          : "Order created; awaiting verified UPI payment via YouPI PG.",
      ]
    );

    const created = await tx.queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [orderId]
    );
    return hydrateOrder(created!, tx);
  });
}

export async function restoreOrderInventory(
  orderId: string,
  tx?: DbClient
): Promise<void> {
  const db = tx || (await getDb());
  const items = await db.queryAll<{ variant_id: string; quantity: number }>(
    "SELECT variant_id, quantity FROM order_items WHERE order_id = ?",
    [orderId]
  );
  for (const item of items) {
    await db.execute(
      "UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?",
      [Number(item.quantity), item.variant_id]
    );
  }
}

export async function hydrateOrder(
  row: Record<string, unknown>,
  tx?: DbClient
): Promise<Order> {
  const db = tx || (await getDb());
  const orderId = String(row.id);

  const itemsRows = await db.queryAll<Record<string, unknown>>(
    "SELECT * FROM order_items WHERE order_id = ?",
    [orderId]
  );

  const historyRows = await db.queryAll<Record<string, unknown>>(
    "SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC",
    [orderId]
  );

  const paymentRow = await db.queryOne<Record<string, unknown>>(
    "SELECT gateway_order_id, gateway_payment_id, status FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1",
    [orderId]
  );

  const items: OrderItem[] = itemsRows.map((i) => ({
    id: String(i.id),
    order_id: orderId,
    product_id: String(i.product_id),
    variant_id: String(i.variant_id),
    product_name: String(i.product_name),
    product_slug: String(i.product_slug),
    colour_name: String(i.colour_name),
    size: String(i.size),
    unit_price_inr: Number(i.unit_price_inr),
    quantity: Number(i.quantity),
    line_total_inr: Number(i.line_total_inr),
    image_url: String(i.image_url || ""),
  }));

  const history: OrderStatusHistory[] = historyRows.map((h) => ({
    id: String(h.id),
    order_id: orderId,
    status: String(h.status),
    note: String(h.note),
    changed_by: String(h.changed_by),
    created_at: String(h.created_at),
  }));

  const shippingAddr = (
    typeof row.shipping_address_json === "string"
      ? JSON.parse(row.shipping_address_json)
      : row.shipping_address_json
  ) as ShippingAddressSnapshot;

  const billingAddr = row.billing_address_json
    ? ((typeof row.billing_address_json === "string"
        ? JSON.parse(row.billing_address_json)
        : row.billing_address_json) as ShippingAddressSnapshot)
    : null;

  return {
    id: orderId,
    order_number: String(row.order_number),
    user_id: row.user_id ? String(row.user_id) : null,
    customer_name: String(row.customer_name),
    customer_email: String(row.customer_email),
    customer_phone: String(row.customer_phone),
    shipping_address: shippingAddr,
    billing_address: billingAddr,
    delivery_method: row.delivery_method as Order["delivery_method"],
    payment_method: row.payment_method as Order["payment_method"],
    payment_status: row.payment_status as Order["payment_status"],
    order_status: row.order_status as OrderStatus,
    subtotal_inr: Number(row.subtotal_inr),
    discount_inr: Number(row.discount_inr),
    shipping_inr: Number(row.shipping_inr),
    total_inr: Number(row.total_inr),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    gift_message: row.gift_message ? String(row.gift_message) : null,
    gift_packaging: Boolean(row.gift_packaging),
    tracking_number: row.tracking_number ? String(row.tracking_number) : null,
    shipping_partner: row.shipping_partner ? String(row.shipping_partner) : null,
    tracking_url: row.tracking_url ? String(row.tracking_url) : null,
    payment_ref: paymentRow?.gateway_order_id ? String(paymentRow.gateway_order_id) : null,
    payment_utr: paymentRow?.gateway_payment_id ? String(paymentRow.gateway_payment_id) : null,
    payment_gateway_status: paymentRow?.status ? String(paymentRow.status) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items,
    history,
  };
}

export async function getOrderByNumberAndContact(
  orderNumber: string,
  contact: string
): Promise<Order | null> {
  const db = await getDb();
  const cleanNum = orderNumber.trim().toUpperCase();
  const cleanContact = contact.trim().toLowerCase();
  const cleanDigits = contact.replace(/[^\d]/g, "");

  const row = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE UPPER(order_number) = ?",
    [cleanNum]
  );

  if (!row) return null;

  const emailMatch = String(row.customer_email).toLowerCase() === cleanContact;
  const phoneDigits = String(row.customer_phone).replace(/[^\d]/g, "");
  const phoneMatch =
    cleanDigits.length >= 10 && phoneDigits.endsWith(cleanDigits.slice(-10));

  if (!emailMatch && !phoneMatch) return null;
  return hydrateOrder(row);
}
