import { canSellBatch } from "@/lib/batches/rules";
import type { BatchStatusValue } from "@/lib/batches/types";
import type { CartCatalog, SellableItem } from "@/lib/catalog/port";

/**
 * The status of each product's current batch: the newest tested one, that
 * is the newest by pack date that is no longer a draft (a draft is still
 * being tested, so packing carries on from the batch before it). Products
 * with no tested batch are left out of the map, and can't be sold.
 */
export interface CurrentBatchLookup {
  currentBatchStatuses(productSlugs: readonly string[]): Promise<Map<string, BatchStatusValue>>;
}

export type BatchVerdict = "sellable" | "failed" | "coming_soon";

/**
 * What an item's batches allow (Tech Lead's rules):
 * - the newest tested (non-draft) batch decides; a newer draft doesn't block;
 * - a product with no tested batch can't sell: "coming_soon", since the site
 *   promises a lab report for every batch;
 * - a combo takes the worst of its masalas ("failed" before "coming_soon").
 * An item with no batchProducts isn't checked.
 */
export function batchVerdict(item: SellableItem, statuses: ReadonlyMap<string, BatchStatusValue>): BatchVerdict {
  let verdict: BatchVerdict = "sellable";
  for (const slug of item.batchProducts ?? []) {
    const status = statuses.get(slug);
    if (status === undefined) verdict = "coming_soon";
    else if (!canSellBatch(status)) return "failed";
  }
  return verdict;
}

/** True when the item's batches let it be sold. */
export function itemPassesBatchCheck(item: SellableItem, statuses: ReadonlyMap<string, BatchStatusValue>): boolean {
  return batchVerdict(item, statuses) === "sellable";
}

/**
 * Wraps the cart's catalogue so a pack whose current batch failed its lab
 * tests (canSellBatch from 3.1) counts as sold out, and one with no tested
 * batch yet shows as "Coming soon". The cart and the pay
 * step both price through this, so such a pack can't be added to a cart
 * that checks out, and checkout refuses it again at the pay button.
 */
export function withBatchCheck(catalog: CartCatalog, lookup: CurrentBatchLookup): CartCatalog {
  return {
    async findSellable(skuIds) {
      const items = await catalog.findSellable(skuIds);
      const slugs = [...new Set([...items.values()].flatMap((item) => item.batchProducts ?? []))];
      if (slugs.length === 0) return items;
      const statuses = await lookup.currentBatchStatuses(slugs);
      return new Map(
        [...items].map(([skuId, item]) => [
          skuId,
          withVerdict(item, batchVerdict(item, statuses)),
        ]),
      );
    },
  };
}

function withVerdict(item: SellableItem, verdict: BatchVerdict): SellableItem {
  if (verdict === "failed") return { ...item, available: 0 };
  if (verdict === "coming_soon") return { ...item, available: 0, comingSoon: true };
  return item;
}
