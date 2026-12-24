import { canSellBatch } from "@/lib/batches/rules";
import type { BatchStatusValue } from "@/lib/batches/types";
import type { CartCatalog, SellableItem } from "@/lib/catalog/port";

/**
 * The status of each product's current batch: the newest one by pack date
 * that is no longer a draft (a draft is still being recorded, so packing
 * carries on from the batch before it). Products with no such batch are
 * left out of the map.
 */
export interface CurrentBatchLookup {
  currentBatchStatuses(productSlugs: readonly string[]): Promise<Map<string, BatchStatusValue>>;
}

/** True unless one of the item's products has a current batch that can't be sold. */
export function itemPassesBatchCheck(item: SellableItem, statuses: ReadonlyMap<string, BatchStatusValue>): boolean {
  return (item.batchProducts ?? []).every((slug) => {
    const status = statuses.get(slug);
    return status === undefined || canSellBatch(status);
  });
}

/**
 * Wraps the cart's catalogue so a pack whose current batch failed its lab
 * tests (canSellBatch from 3.1) counts as sold out. The cart and the pay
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
          itemPassesBatchCheck(item, statuses) ? item : { ...item, available: 0 },
        ]),
      );
    },
  };
}
