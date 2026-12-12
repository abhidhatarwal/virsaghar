import type { MetadataRoute } from "next";
import { getCategories, getCollections, queryProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const staticRoutes = [
    "",
    "/shop",
    "/new-arrivals",
    "/bestsellers",
    "/our-story",
    "/contact",
    "/faqs",
    "/size-guide",
    "/track-order",
    "/shipping-policy",
    "/return-exchange-policy",
    "/refund-policy",
    "/cancellation-policy",
    "/privacy-policy",
    "/terms-conditions",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.7,
  }));

  const categories = (await getCategories()).map((c) => ({
    url: `${base}/collections/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const collections = (await getCollections()).map((c) => ({
    url: `${base}/collections/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const { products } = await queryProducts({ limit: 500 });
  const productRoutes = products.map((p) => ({
    url: `${base}/products/${p.slug}`,
    lastModified: new Date(p.updated_at),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...categories, ...collections, ...productRoutes];
}
