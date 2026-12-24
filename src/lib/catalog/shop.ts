import { cacheLife, cacheTag } from "next/cache";
import { getPrisma } from "@/lib/db/prisma";
import {
  claimProblems,
  factualBadges,
  isApprovalValid,
  PRODUCT_CLAIM_FIELDS,
  type Badge,
  type GuardedClaim,
} from "./claims";
import { CATALOG_TAG } from "./tags";

/**
 * Catalogue reads for the shop. Cached and tagged, so admin saves
 * (updateTag(CATALOG_TAG)) show straight away. Changes made outside admin,
 * such as npm run db:seed while the site runs, show within a few minutes
 * (or restart npm run dev).
 */

async function findPublishedProduct(slug: string) {
  return getPrisma().product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { packSizes: { orderBy: [{ sortOrder: "asc" }, { grams: "asc" }] } },
  });
}

type ProductRow = NonNullable<Awaited<ReturnType<typeof findPublishedProduct>>>;

export type ShopProduct = ProductRow & {
  /** Badges backed by recorded facts only (task 1.3). */
  badges: Badge[];
  /** True when the text makes a claim with no valid record behind it. */
  hasUnbackedClaim: boolean;
};

/** A published product with its pack sizes, or null. Drafts never show. */
export async function getPublishedProduct(slug: string): Promise<ShopProduct | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const product = await findPublishedProduct(slug);
  if (!product) return null;

  // Worked out inside the cache, so an approval that expires stops counting
  // within the cache lifetime.
  const approvals = await getPrisma().claimApproval.findMany({
    where: { OR: [{ productId: product.id }, { productId: null }] },
    select: { kind: true, validUntil: true },
  });
  const today = new Date();
  const approved = new Set<GuardedClaim>(
    approvals.filter((a) => isApprovalValid(a.validUntil, today)).map((a) => a.kind),
  );
  const problems = claimProblems({
    fields: PRODUCT_CLAIM_FIELDS,
    values: product as unknown as Record<string, string>,
    approved,
  });

  return { ...product, badges: factualBadges(product.isVeg, approved), hasUnbackedClaim: problems.length > 0 };
}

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
