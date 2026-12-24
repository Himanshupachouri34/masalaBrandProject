import { describe, expect, it } from "vitest";
import { InMemoryStockStore, reclaimOrderStock, releaseOrderStock } from "@/lib/stock";

const SKU = "TEST-HING-50G";
const order = { id: "TEST-ORDER-1", cartLines: JSON.stringify([{ skuId: SKU, quantity: 2 }]) };

function released() {
  const flags = new Set<string>();
  return {
    flags,
    claimRelease: async (id: string) => (flags.has(id) ? false : (flags.add(id), true)),
    claimReclaim: async (id: string) => flags.delete(id),
    undoReclaim: async (id: string) => void flags.add(id),
  };
}
const left = async (store: InMemoryStockStore) => (await store.available([SKU])).get(SKU);

describe("releaseStock after a failed or abandoned payment", () => {
  it("gives the order's packs back", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    expect(await releaseOrderStock(order, { store, ...released() })).toEqual({ status: "released", packs: 2 });
    expect(await left(store)).toBe(2);
  });

  it("never gives the same order back twice, even if two failures race", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    const flags = released();
    const results = await Promise.all([
      releaseOrderStock(order, { store, ...flags }),
      releaseOrderStock(order, { store, ...flags }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["already_released", "released"]);
    expect(await left(store)).toBe(2);
  });

  it("does nothing for an order with no stored lines", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    expect(await releaseOrderStock({ id: "X", cartLines: null }, { store, ...released() })).toEqual({ status: "no_lines" });
  });
});

describe("reclaimStock before a retried payment", () => {
  it("takes the packs again", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    const flags = released();
    await releaseOrderStock(order, { store, ...flags });
    expect(await reclaimOrderStock(order, { store, ...flags })).toEqual({ status: "reclaimed" });
    expect(await left(store)).toBe(0);
  });

  it("refuses if the packs sold meanwhile, and keeps the order marked released", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    const flags = released();
    await releaseOrderStock(order, { store, ...flags });
    await store.take([{ skuId: SKU, quantity: 2 }]); // someone else bought them
    expect(await reclaimOrderStock(order, { store, ...flags })).toEqual({ status: "out_of_stock", skuId: SKU });
    expect(flags.flags.has(order.id)).toBe(true);
  });

  it("does nothing for an order that still holds its stock", async () => {
    const store = new InMemoryStockStore({ [SKU]: 5 });
    expect(await reclaimOrderStock(order, { store, ...released() })).toEqual({ status: "not_released" });
    expect(await left(store)).toBe(5);
  });
});
