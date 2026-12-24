import { describe, expect, it } from "vitest";
import type { BatchStatusValue } from "@/lib/batches/types";
import { lockTotal, priceCart, type ShippingSettings } from "@/lib/cart";
import { type CurrentBatchLookup, itemPassesBatchCheck, withBatchCheck } from "@/lib/cart/batch-check";
import type { CartCatalog, SellableItem } from "@/lib/catalog/port";

// Made-up items and batches for tests only (not shop data).
function item(skuId: string, batchProducts?: string[]): SellableItem {
  return {
    skuId,
    productName: { en: skuId, hi: skuId },
    packLabel: "100 g",
    unitPricePaise: 14900,
    available: 10,
    ...(batchProducts ? { batchProducts } : {}),
  };
}
const HALDI = item("TEST-HALDI-100G", ["test-haldi"]);
const DHANIYA = item("TEST-DHANIYA-100G", ["test-dhaniya"]);
const COMBO = item("TEST-COMBO", ["test-haldi", "test-dhaniya"]);
const UNKNOWN = item("TEST-HING-10G");

const catalog: CartCatalog = {
  async findSellable(skuIds) {
    const all = new Map([HALDI, DHANIYA, COMBO, UNKNOWN].map((i) => [i.skuId, i]));
    return new Map([...all].filter(([id]) => skuIds.includes(id)));
  },
};
const statuses = new Map<string, BatchStatusValue>([
  ["test-haldi", "READY_TO_SELL"],
  ["test-dhaniya", "FAILED"],
]);
const lookup: CurrentBatchLookup = {
  async currentBatchStatuses(slugs) {
    return new Map([...statuses].filter(([slug]) => slugs.includes(slug)));
  },
};
const shipping: ShippingSettings = {
  freeShippingThresholdPaise: 49900,
  shippingFeePaise: 4900,
  gstRatePercent: 5,
  sample: false,
};

describe("lab-tested batches only (canSellBatch in cart and checkout)", () => {
  it("lets a pack sell when its current batch is ready to sell", async () => {
    const items = await withBatchCheck(catalog, lookup).findSellable([HALDI.skuId]);
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping);
    expect(totals.canCheckout).toBe(true);
  });

  it("a pack from a failed batch can't be bought: the cart shows it sold out and checkout refuses", async () => {
    const items = await withBatchCheck(catalog, lookup).findSellable([HALDI.skuId, DHANIYA.skuId]);
    expect(items.get(DHANIYA.skuId)?.available).toBe(0);
    const totals = priceCart(
      [
        { skuId: HALDI.skuId, quantity: 1 },
        { skuId: DHANIYA.skuId, quantity: 1 },
      ],
      items,
      shipping,
    );
    expect(totals.problems).toContainEqual({ kind: "sold_out", skuId: DHANIYA.skuId });
    expect(totals.canCheckout).toBe(false);
    // The pay button prices again through the same check, so it charges nothing.
    expect(lockTotal(totals.totalPaise, totals)).toEqual({ ok: false, reason: "cannot_checkout" });
  });

  it("blocks a combo when any of its masalas has a failed batch", async () => {
    const items = await withBatchCheck(catalog, lookup).findSellable([COMBO.skuId]);
    expect(items.get(COMBO.skuId)?.available).toBe(0);
  });

  it("leaves a pack alone when the catalogue gives no products or no batch is recorded", async () => {
    const items = await withBatchCheck(catalog, lookup).findSellable([UNKNOWN.skuId]);
    expect(items.get(UNKNOWN.skuId)?.available).toBe(10);
    expect(itemPassesBatchCheck(item("X", ["test-unrecorded"]), statuses)).toBe(true);
  });

  it("treats only READY_TO_SELL as sellable", () => {
    const one = item("X", ["p"]);
    expect(itemPassesBatchCheck(one, new Map([["p", "READY_TO_SELL"]]))).toBe(true);
    expect(itemPassesBatchCheck(one, new Map([["p", "FAILED"]]))).toBe(false);
    expect(itemPassesBatchCheck(one, new Map([["p", "DRAFT"]]))).toBe(false);
  });
});
