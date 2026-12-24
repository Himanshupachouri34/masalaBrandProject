import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/catalog/collection-view";
import { routing } from "@/i18n/routing";
import { findCollection, getCollectionProducts, SUB_COLLECTION_SLUGS } from "@/lib/collections";

/** Hing, Blends and Combos (task 1.4), in both languages. */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    SUB_COLLECTION_SLUGS.map((collection) => ({ locale, collection })),
  );
}

function subCollection(slug: string) {
  const collection = findCollection(slug);
  // /shop/all would duplicate /shop.
  return collection && collection.slug !== "all" ? collection : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/shop/[collection]">): Promise<Metadata> {
  const { locale, collection: slug } = await params;
  const collection = subCollection(slug);
  if (!collection) return {};
  const t = await getTranslations({ locale, namespace: "Collections" });
  return {
    title: `${t(`${collection.messageKey}.title`)} | SAMPLE-Masala Co.`,
    // Placeholder until the catalogue (F3) or the real story (8.1): keep out of search results.
    robots: { index: false, follow: true },
  };
}

export default async function CollectionPage({ params }: PageProps<"/[locale]/shop/[collection]">) {
  const { locale, collection: slug } = await params;
  const collection = subCollection(slug);
  if (!collection) notFound();
  setRequestLocale(locale);
  const products = await getCollectionProducts(collection);
  return <CollectionView collection={collection} products={products} />;
}
