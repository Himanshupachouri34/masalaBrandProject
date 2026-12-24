/**
 * Shop collections (task 1.4). Each one is a page under /shop and an item
 * in the site menu.
 *
 * `categories` uses the ProductCategory names from the catalogue model in
 * task F3 (HING, BLEND, SINGLE, COMBO). An empty list means every product.
 * Until F3 is in develop, collection pages show an empty state; wiring them
 * to the catalogue only needs getCollectionProducts() below.
 */
export const COLLECTIONS = [
  { slug: "all", path: "/shop", messageKey: "shopAll", categories: [] },
  { slug: "hing", path: "/shop/hing", messageKey: "hing", categories: ["HING"] },
  { slug: "blends", path: "/shop/blends", messageKey: "blends", categories: ["BLEND"] },
  { slug: "combos", path: "/shop/combos", messageKey: "combos", categories: ["COMBO"] },
] as const;

export type Collection = (typeof COLLECTIONS)[number];
export type CollectionSlug = Collection["slug"];

/** Collections that have their own /shop/<slug> page (everything but "all"). */
export const SUB_COLLECTION_SLUGS = COLLECTIONS.filter((c) => c.slug !== "all").map((c) => c.slug);

export function findCollection(slug: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.slug === slug);
}

/** What a collection page needs to show one product card. */
export interface CollectionProduct {
  slug: string;
  name: string;
  altName?: string;
  packLabel: string;
  pricePaise: number;
  priceFrom: boolean;
}

/**
 * Products in a collection, in menu order. Returns none until the
 * catalogue (task F3) lands; then read published products whose category
 * is in `collection.categories` here.
 */
export async function getCollectionProducts(collection: Collection): Promise<CollectionProduct[]> {
  void collection;
  return [];
}
