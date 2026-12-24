import { cacheLife, cacheTag } from "next/cache";
import { getPrisma } from "@/lib/db/prisma";
import { CATALOG_TAG } from "./tags";

/**
 * Catalogue reads for the shop. Cached and tagged, so admin saves
 * (updateTag(CATALOG_TAG)) show straight away. Changes made outside admin,
 * such as npm run db:seed while the site runs, show within a few minutes
 * (or restart npm run dev).
 */

/** A published product with its pack sizes, or null. Drafts never show. */
export async function getPublishedProduct(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  return getPrisma().product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { packSizes: { orderBy: [{ sortOrder: "asc" }, { grams: "asc" }] } },
  });
}

export type ShopProduct = NonNullable<Awaited<ReturnType<typeof getPublishedProduct>>>;

/** Web address names of every published product. */
export async function listPublishedSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const rows = await getPrisma().product.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
  });
  return rows.map((r) => r.slug);
}
