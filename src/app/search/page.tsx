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
  title: "Search Juttis",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const { products } = await queryProducts({ limit: 100 });

  return (
    <CatalogExplorer
      title={q ? `Search Results for “${q}”` : "Search VIRSA GHAR"}
      subtitle={
        q
          ? "Search across product names, categories, collections, SKUs and descriptions."
          : "Explore our entire jutti catalog."
      }
      initialProducts={products}
      categories={await getCategories()}
      collections={await getCollections()}
      availableColours={await getAvailableColours()}
      initialSearchQuery={q}
    />
  );
}
