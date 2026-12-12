import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAvailableColours,
  getCategories,
  getCollections,
  queryProducts,
} from "@/lib/catalog";
import { CatalogExplorer } from "@/components/CatalogExplorer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const collections = await getCollections();
  const cat = categories.find((c) => c.slug === slug);
  const col = collections.find((c) => c.slug === slug);
  const title = cat?.name || col?.name || "Collection";
  const description =
    cat?.description ||
    col?.description ||
    "Curated Punjabi juttis by VIRSA GHAR.";

  return { title, description };
}

export default async function CollectionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getCategories();
  const collections = await getCollections();
  const colours = await getAvailableColours();

  const cat = categories.find((c) => c.slug === slug);
  const col = collections.find((c) => c.slug === slug);

  if (!cat && !col) {
    notFound();
  }

  const { products } = await queryProducts({
    categorySlug: cat ? cat.slug : undefined,
    collectionSlug: col ? col.slug : undefined,
    limit: 100,
  });

  return (
    <CatalogExplorer
      title={cat?.name || col?.name || "Collection"}
      subtitle={cat?.description || col?.description}
      initialProducts={products}
      categories={categories}
      collections={collections}
      availableColours={colours}
      lockedCategorySlug={cat?.slug}
      lockedCollectionSlug={col?.slug}
    />
  );
}
