import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateAndComputeCoupon } from "@/lib/orders";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const body = (await req.json()) as {
    code?: string;
    subtotalInr?: number;
    customerEmail?: string;
    productIds?: string[];
  };

  const result = await validateAndComputeCoupon({
    code: body.code || "",
    subtotalInr: Number(body.subtotalInr || 0),
    userId: user?.id || null,
    customerEmail: body.customerEmail || user?.email || null,
    productIds: body.productIds || [],
  });

  return NextResponse.json(result, { status: result.valid ? 200 : 400 });
}
