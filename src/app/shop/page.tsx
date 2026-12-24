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
  title: "Shop All Punjabi Juttis",
  description:
    "Explore the complete VIRSA GHAR collection of Phulkari, embroidered, wedding, festive and everyday Punjabi juttis.",
};

export default async function ShopPage() {
  const settings = await getSiteSettings();
  const { products } = await queryProducts({ limit: 100 });
  const categories = await getCategories();
  const collections = await getCollections();
  const colours = await getAvailableColours();

  return (
    <CatalogExplorer
      title={settings.website_pages.shop.title}
      subtitle={settings.website_pages.shop.subtitle}
      initialProducts={products}
      categories={categories}
      collections={collections}
      availableColours={colours}
    />
  );
}
