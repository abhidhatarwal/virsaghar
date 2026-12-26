import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderByNumberAndContact } from "@/lib/orders";
import { fetchShiprocketTracking } from "@/lib/integrations/shiprocket";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`track-order:${ip}`, 15, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const orderNumber = sanitizeText(searchParams.get("orderNumber"), 40);
  const contact = sanitizeText(searchParams.get("contact"), 120);

  if (!orderNumber || !contact) {
    return NextResponse.json(
      { error: "Please provide both your Order ID and registered email or mobile number." },
      { status: 400 }
    );
  }

  const order = await getOrderByNumberAndContact(orderNumber, contact);
  if (!order) {
    return NextResponse.json(
      { error: "No matching order found. Please verify your Order ID and contact details." },
      { status: 404 }
    );
  }

  let courierTracking = null;
  if (order.tracking_number) {
    courierTracking = await fetchShiprocketTracking(order.tracking_number);
  }

  // Mask street-level PII unless caller is signed in as the order owner or staff
  const viewer = await getCurrentUser();
  const isOwnerOrStaff =
    Boolean(viewer) &&
    (viewer!.role === "admin" ||
      Boolean(viewer!.department) ||
      viewer!.id === order.user_id ||
      viewer!.email.toLowerCase() === order.customer_email.toLowerCase());

  if (!isOwnerOrStaff) {
    const redactedOrder = {
      ...order,
      customer_email: "",
      customer_phone: "",
      billing_address: null,
      shipping_address: {
        ...order.shipping_address,
        email: "",
        phone: "",
        house_flat: "",
        street_locality: "",
        landmark: "",
      },
    };
    return NextResponse.json({ order: redactedOrder, courierTracking });
  }

  return NextResponse.json({ order, courierTracking });
}
