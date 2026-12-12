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
  title: "New Arrivals",
  description: "Latest Punjabi jutti releases from VIRSA GHAR.",
};

export default async function NewArrivalsPage() {
  const { products } = await queryProducts({ sort: "newest", limit: 100 });
  return (
    <CatalogExplorer
      title="New Arrivals"
      subtitle="Fresh from our collection — ordered automatically by latest publication date."
      initialProducts={products}
      categories={await getCategories()}
      collections={await getCollections()}
      availableColours={await getAvailableColours()}
    />
  );
}
