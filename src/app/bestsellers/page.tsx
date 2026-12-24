import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import {
  getAvailableColours,
  getCategories,
  getCollections,
  queryProducts,
} from "@/lib/catalog";
import { CatalogExplorer } from "@/components/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bestsellers — The Loved Collection",
  description: "Most-loved Punjabi juttis from VIRSA GHAR.",
};

export default async function BestsellersPage() {
  const settings = await getSiteSettings();
  const { products } = await queryProducts({
    bestsellerOnly: true,
    sort: "bestselling",
    limit: 100,
  });
  return (
    <CatalogExplorer
      title={settings.website_pages.bestsellers.title}
      subtitle={settings.website_pages.bestsellers.subtitle}
      initialProducts={products}
      categories={await getCategories()}
      collections={await getCollections()}
      availableColours={await getAvailableColours()}
    />
  );
}
