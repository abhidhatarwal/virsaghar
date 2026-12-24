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
  title: "New Arrivals",
  description: "Latest Punjabi jutti releases from VIRSA GHAR.",
};

export default async function NewArrivalsPage() {
  const settings = await getSiteSettings();
  const { products } = await queryProducts({ sort: "newest", limit: 100 });
  return (
    <CatalogExplorer
      title={settings.website_pages.new_arrivals.title}
      subtitle={settings.website_pages.new_arrivals.subtitle}
      initialProducts={products}
      categories={await getCategories()}
      collections={await getCollections()}
      availableColours={await getAvailableColours()}
    />
  );
}
