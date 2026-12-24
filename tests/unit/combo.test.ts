import { describe, expect, it } from "vitest";
import {
  assertValidCombo,
  type ComboDefinition,
  comboAvailable,
  ComboStockStore,
  expandCombos,
  InMemoryStockStore,
} from "@/lib/stock";

// Made-up ids for tests only (not shop data).
const COMBO: ComboDefinition = {
  comboSkuId: "TEST-STARTER-COMBO",
  components: [
    { skuId: "TEST-HALDI-100G", quantity: 1 },
    { skuId: "TEST-MIRCH-100G", quantity: 1 },
    { skuId: "TEST-DHANIYA-100G", quantity: 1 },
  ],
};
const combos = new Map([[COMBO.comboSkuId, COMBO]]);

function storeWith(haldi: number, mirch: number, dhaniya: number) {
  const base = new InMemoryStockStore({
    "TEST-HALDI-100G": haldi,
    "TEST-MIRCH-100G": mirch,
    "TEST-DHANIYA-100G": dhaniya,
  });
  return { base, store: new ComboStockStore(base, combos) };
}

describe("buying the combo takes stock from each of the three", () => {
  it("takes one pack of each masala per combo", async () => {
    const { base, store } = storeWith(5, 5, 5);
    expect(await store.take([{ skuId: COMBO.comboSkuId, quantity: 2 }])).toEqual({ ok: true });
    const left = await base.available(COMBO.components.map((c) => c.skuId));
    expect([...left.values()]).toEqual([3, 3, 3]);
  });

  it("counts a combo and a loose pack of the same masala together", async () => {
    const { store } = storeWith(1, 5, 5);
    const result = await store.take([
      { skuId: COMBO.comboSkuId, quantity: 1 },
      { skuId: "TEST-HALDI-100G", quantity: 1 },
    ]);
    expect(result).toMatchObject({ ok: false, skuId: "TEST-HALDI-100G" });
  });

  it("refuses the combo when any one masala is sold out, and names the combo", async () => {
    const { base, store } = storeWith(5, 0, 5);
    expect(await store.take([{ skuId: COMBO.comboSkuId, quantity: 1 }])).toEqual({
      ok: false,
      reason: "sold_out",
      skuId: COMBO.comboSkuId,
      available: 0,
    });
    expect((await base.available(["TEST-HALDI-100G"])).get("TEST-HALDI-100G")).toBe(5);
  });

  it("puts each masala back when a combo order is cancelled", async () => {
    const { base, store } = storeWith(2, 2, 2);
    await store.take([{ skuId: COMBO.comboSkuId, quantity: 2 }]);
    await store.putBack([{ skuId: COMBO.comboSkuId, quantity: 2 }]);
    expect([...(await base.available(COMBO.components.map((c) => c.skuId))).values()]).toEqual([2, 2, 2]);
  });

  it("two orders for the last combo: the second is refused", async () => {
    const { store } = storeWith(1, 1, 1);
    const results = await Promise.all([
      store.take([{ skuId: COMBO.comboSkuId, quantity: 1 }]),
      store.take([{ skuId: COMBO.comboSkuId, quantity: 1 }]),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });
});

describe("combo availability", () => {
  it("is limited by the masala that runs out first", async () => {
    const { store } = storeWith(4, 2, 9);
    expect((await store.available([COMBO.comboSkuId])).get(COMBO.comboSkuId)).toBe(2);
    expect(comboAvailable(COMBO, new Map([["TEST-HALDI-100G", 4]]))).toBe(0);
  });

  it("expands combo lines into their masalas", () => {
    expect(expandCombos([{ skuId: COMBO.comboSkuId, quantity: 3 }], combos)).toEqual([
      { skuId: "TEST-HALDI-100G", quantity: 3 },
      { skuId: "TEST-MIRCH-100G", quantity: 3 },
      { skuId: "TEST-DHANIYA-100G", quantity: 3 },
    ]);
  });
});

describe("combo definition", () => {
  it("must be three different masalas", () => {
    expect(() => assertValidCombo(COMBO)).not.toThrow();
    expect(() =>
      assertValidCombo({ ...COMBO, components: COMBO.components.slice(0, 2) }),
    ).toThrow(/exactly 3/);
    expect(() =>
      assertValidCombo({
        ...COMBO,
        components: [COMBO.components[0], COMBO.components[0], COMBO.components[1]],
      }),
    ).toThrow(/exactly 3/);
  });

  it("can't contain itself", () => {
    expect(() =>
      assertValidCombo({
        ...COMBO,
        components: [...COMBO.components.slice(0, 2), { skuId: COMBO.comboSkuId, quantity: 1 }],
      }),
    ).toThrow(/itself/);
  });
});
