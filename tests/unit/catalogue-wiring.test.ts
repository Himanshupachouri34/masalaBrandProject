import { describe, expect, it } from "vitest";
import { priceCart } from "@/lib/cart";
import { toSellable } from "@/lib/catalog/db-catalog";
import { ComboStockStore, InMemoryStockStore, parseComboSettings } from "@/lib/stock";

// Same shape as the seed: the combo SKU and its three 100 g parts.
const combos = parseComboSettings({
  starterComboSku: "SAMPLE-COMBO-300",
  starterComboParts: "SAMPLE-HALDI-100:1,SAMPLE-MIRCH-100:1,SAMPLE-DHANIYA-100:1",
});
const comboMap = new Map(combos.map((c) => [c.comboSkuId, c]));

describe("catalogue -> cart -> checkout, combo -> stock", () => {
  it("shows the combo with the stock of its scarcest part, and prices it from its own pack", async () => {
    const base = new InMemoryStockStore({
      "SAMPLE-HALDI-100": 7,
      "SAMPLE-MIRCH-100": 3,
      "SAMPLE-DHANIYA-100": 5,
      "SAMPLE-COMBO-300": 999, // the combo's own stock column is ignored
    });
    const stock = new ComboStockStore(base, comboMap);
    const available = await stock.available(["SAMPLE-COMBO-300"]);
    const combo = toSellable(
      { sku: "SAMPLE-COMBO-300", grams: 300, pricePaise: 24900, nameEn: "SAMPLE-Starter Combo", nameHi: "SAMPLE-स्टार्टर कॉम्बो" },
      available.get("SAMPLE-COMBO-300") ?? 0,
    );
    expect(combo).toMatchObject({ skuId: "SAMPLE-COMBO-300", packLabel: "300 g", unitPricePaise: 24900, available: 3 });

    const totals = priceCart([{ skuId: "SAMPLE-COMBO-300", quantity: 4 }], new Map([[combo.skuId, combo]]), {
      freeShippingThresholdPaise: 49900,
      shippingFeePaise: 4900,
      gstRatePercent: 5,
      sample: true,
    });
    expect(totals.problems).toEqual([{ kind: "not_enough", skuId: "SAMPLE-COMBO-300", available: 3 }]);
  });

  it("buying one combo takes one of each part", async () => {
    const base = new InMemoryStockStore({ "SAMPLE-HALDI-100": 1, "SAMPLE-MIRCH-100": 1, "SAMPLE-DHANIYA-100": 1 });
    const stock = new ComboStockStore(base, comboMap);
    expect(await stock.take([{ skuId: "SAMPLE-COMBO-300", quantity: 1 }])).toEqual({ ok: true });
    expect([...(await base.available(["SAMPLE-HALDI-100", "SAMPLE-MIRCH-100", "SAMPLE-DHANIYA-100"])).values()]).toEqual([
      0, 0, 0,
    ]);
    expect((await stock.available(["SAMPLE-COMBO-300"])).get("SAMPLE-COMBO-300")).toBe(0);
  });
});
