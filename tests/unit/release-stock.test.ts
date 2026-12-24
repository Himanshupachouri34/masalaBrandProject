import { describe, expect, it } from "vitest";
import { InMemoryStockStore, putBackOrderStock, retakeOrderStock } from "@/lib/stock";

const SKU = "TEST-HING-50G";
const order = { id: "TEST-ORDER-1", cartLines: JSON.stringify([{ skuId: SKU, quantity: 2 }]) };
const left = async (store: InMemoryStockStore) => (await store.available([SKU])).get(SKU);

describe("releaseStock after a failed or abandoned payment", () => {
  it("puts the order's packs back", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    expect(await putBackOrderStock(order, store)).toBe(2);
    expect(await left(store)).toBe(2);
  });

  it("does nothing for an order with no stored lines", async () => {
    const store = new InMemoryStockStore({ [SKU]: 0 });
    expect(await putBackOrderStock({ id: "X", cartLines: null }, store)).toBe(0);
    expect(await left(store)).toBe(0);
  });
});

describe("retakeStock before a retried payment", () => {
  it("takes the packs again", async () => {
    const store = new InMemoryStockStore({ [SKU]: 2 });
    expect(await retakeOrderStock(order, store)).toEqual({ ok: true });
    expect(await left(store)).toBe(0);
  });

  it("refuses and takes nothing if the packs sold meanwhile", async () => {
    const store = new InMemoryStockStore({ [SKU]: 1 });
    expect(await retakeOrderStock(order, store)).toEqual({ ok: false, skuId: SKU });
    expect(await left(store)).toBe(1);
  });
});
