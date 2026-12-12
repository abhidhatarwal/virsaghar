import { NextResponse } from "next/server";
import { queryProducts, type CatalogFilters } from "@/lib/catalog";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const filters: CatalogFilters = {
    categorySlug: searchParams.get("category") || undefined,
    collectionSlug: searchParams.get("collection") || undefined,
    colour: searchParams.get("colour") || undefined,
    size: searchParams.get("size") || undefined,
    minPrice: searchParams.get("minPrice")
      ? Number(searchParams.get("minPrice"))
      : undefined,
    maxPrice: searchParams.get("maxPrice")
      ? Number(searchParams.get("maxPrice"))
      : undefined,
    inStockOnly: searchParams.get("inStock") === "true",
    bestsellerOnly: searchParams.get("bestseller") === "true",
    newArrivalOnly: searchParams.get("newArrival") === "true",
    q: searchParams.get("q") || undefined,
    sort: (searchParams.get("sort") as CatalogFilters["sort"]) || "recommended",
    page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
    limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 24,
  };

  const result = await queryProducts(filters);
  return NextResponse.json(result);
}
