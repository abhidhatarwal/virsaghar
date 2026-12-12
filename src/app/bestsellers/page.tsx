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
  title: "Bestsellers — The Loved Collection",
  description: "Most-loved Punjabi juttis from VIRSA GHAR.",
};

export default async function BestsellersPage() {
  const { products } = await queryProducts({
    bestsellerOnly: true,
    sort: "bestselling",
    limit: 100,
  });
  return (
    <CatalogExplorer
      title="The Loved Collection — Bestsellers"
      subtitle="Our most-loved expressions of Punjabi craftsmanship and festive style."
      initialProducts={products}
      categories={await getCategories()}
      collections={await getCollections()}
      availableColours={await getAvailableColours()}
    />
  );
}
