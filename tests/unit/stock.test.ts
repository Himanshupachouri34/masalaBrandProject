import { describe, expect, it } from "vitest";
import { canBuy, InMemoryStockStore, maxBuyable, normaliseLines, stockState } from "@/lib/stock";

// Made-up SKU ids for tests only (not shop data).
const LAST_PACK = "TEST-HING-50G";
const PLENTY = "TEST-HALDI-100G";

describe("stock goes down on each order", () => {
  it("takes the ordered quantity off the stock", async () => {
    const store = new InMemoryStockStore({ [PLENTY]: 10 });
    expect(await store.take([{ skuId: PLENTY, quantity: 3 }])).toEqual({ ok: true });
    expect((await store.available([PLENTY])).get(PLENTY)).toBe(7);
  });

  it("merges repeated lines for the same pack size", async () => {
    const store = new InMemoryStockStore({ [PLENTY]: 3 });
    const result = await store.take([
      { skuId: PLENTY, quantity: 2 },
      { skuId: PLENTY, quantity: 2 },
    ]);
    expect(result).toEqual({ ok: false, reason: "not_enough", skuId: PLENTY, available: 3 });
    expect((await store.available([PLENTY])).get(PLENTY)).toBe(3);
  });

  it("takes all lines of an order or none of them", async () => {
    const store = new InMemoryStockStore({ [PLENTY]: 5, [LAST_PACK]: 0 });
    const result = await store.take([
      { skuId: PLENTY, quantity: 1 },
      { skuId: LAST_PACK, quantity: 1 },
    ]);
    expect(result).toMatchObject({ ok: false, reason: "sold_out", skuId: LAST_PACK });
    expect((await store.available([PLENTY])).get(PLENTY)).toBe(5);
  });

  it("puts stock back for a cancelled order", async () => {
    const store = new InMemoryStockStore({ [PLENTY]: 2 });
    await store.take([{ skuId: PLENTY, quantity: 2 }]);
    await store.putBack([{ skuId: PLENTY, quantity: 2 }]);
    expect((await store.available([PLENTY])).get(PLENTY)).toBe(2);
  });

  it("refuses unknown pack sizes", async () => {
    const store = new InMemoryStockStore({});
    expect(await store.take([{ skuId: "TEST-NOPE", quantity: 1 }])).toMatchObject({
      ok: false,
      reason: "unknown_sku",
    });
  });
});

describe("two orders for the last pack", () => {
  it("the first gets it and the second is refused", async () => {
    const store = new InMemoryStockStore({ [LAST_PACK]: 1 });
    const first = await store.take([{ skuId: LAST_PACK, quantity: 1 }]);
    const second = await store.take([{ skuId: LAST_PACK, quantity: 1 }]);
    expect(first).toEqual({ ok: true });
    expect(second).toEqual({ ok: false, reason: "sold_out", skuId: LAST_PACK, available: 0 });
    expect((await store.available([LAST_PACK])).get(LAST_PACK)).toBe(0);
  });

  it("exactly one succeeds when both arrive at the same moment", async () => {
    const store = new InMemoryStockStore({ [LAST_PACK]: 1 });
    const results = await Promise.all([
      store.take([{ skuId: LAST_PACK, quantity: 1 }]),
      store.take([{ skuId: LAST_PACK, quantity: 1 }]),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toHaveLength(1);
    expect((await store.available([LAST_PACK])).get(LAST_PACK)).toBe(0);
  });
});

describe("sold-out pack sizes can't be bought", () => {
  it("marks zero stock as sold out", () => {
    expect(stockState(0)).toBe("sold_out");
    expect(stockState(1)).toBe("in_stock");
  });

  it("allows only whole quantities up to what is left", () => {
    expect(canBuy(0, 1)).toBe(false);
    expect(canBuy(2, 2)).toBe(true);
    expect(canBuy(2, 3)).toBe(false);
    expect(canBuy(2, 0)).toBe(false);
    expect(canBuy(2, 1.5)).toBe(false);
    expect(maxBuyable(0)).toBe(0);
    expect(maxBuyable(4)).toBe(4);
  });

  it("rejects quantities below 1", () => {
    expect(() => normaliseLines([{ skuId: PLENTY, quantity: 0 }])).toThrow(RangeError);
    expect(() => normaliseLines([{ skuId: PLENTY, quantity: -2 }])).toThrow(RangeError);
  });
});
