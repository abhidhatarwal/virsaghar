import { NextResponse } from "next/server";
import { getOrderByNumberAndContact } from "@/lib/orders";
import { fetchShiprocketTracking } from "@/lib/integrations/shiprocket";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber") || "";
  const contact = searchParams.get("contact") || "";

  if (!orderNumber.trim() || !contact.trim()) {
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

  return NextResponse.json({ order, courierTracking });
}
