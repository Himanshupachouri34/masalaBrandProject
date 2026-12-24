import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CollectionView } from "@/components/catalog/collection-view";
import { COLLECTIONS, getCollectionProducts } from "@/lib/collections";

const ALL = COLLECTIONS[0];

export async function generateMetadata({ params }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Collections" });
  return {
    title: `${t(`${ALL.messageKey}.title`)} | SAMPLE-Masala Co.`,
    // Placeholder until the catalogue (F3) or the real story (8.1): keep out of search results.
    robots: { index: false, follow: true },
  };
}

/** Shop all: every product (task 1.4). */
export default async function ShopAllPage({ params }: PageProps<"/[locale]/shop">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const products = await getCollectionProducts(ALL);
  return <CollectionView collection={ALL} products={products} />;
}
