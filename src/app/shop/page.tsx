import type { Metadata } from "next";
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

export default function ShopPage() {
  const { products } = queryProducts({ limit: 100 });
  const categories = getCategories();
  const collections = getCollections();
  const colours = getAvailableColours();

  return (
    <CatalogExplorer
      title="All Punjabi Juttis"
      subtitle="Refined silhouettes inspired by Punjabi heritage, culture and timeless embroidery. Demo catalog entries are marked for preview."
      initialProducts={products}
      categories={categories}
      collections={collections}
      availableColours={colours}
    />
  );
}
