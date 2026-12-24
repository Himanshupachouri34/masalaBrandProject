import { describe, expect, it } from "vitest";
import { toComboDefinitions } from "@/lib/catalog/combos";
import { assertValidCombo } from "@/lib/stock/combo";

describe("toComboDefinitions", () => {
  const items = [
    { packSizeId: "haldi-100", quantity: 1 },
    { packSizeId: "mirch-100", quantity: 1 },
    { packSizeId: "dhaniya-100", quantity: 1 },
  ];

  it("keys each combo by its own pack size, in 2.2's shape", () => {
    const combos = toComboDefinitions([{ comboPackSizeIds: ["combo-300"], items }]);
    const combo = combos.get("combo-300");
    expect(combo).toEqual({
      comboSkuId: "combo-300",
      components: [
        { skuId: "haldi-100", quantity: 1 },
        { skuId: "mirch-100", quantity: 1 },
        { skuId: "dhaniya-100", quantity: 1 },
      ],
    });
    expect(() => assertValidCombo(combo!)).not.toThrow();
  });

  it("gives every pack size of a combo the same contents", () => {
    const combos = toComboDefinitions([{ comboPackSizeIds: ["combo-a", "combo-b"], items }]);
    expect([...combos.keys()]).toEqual(["combo-a", "combo-b"]);
  });

  it("skips a combo with no contents yet", () => {
    expect(toComboDefinitions([{ comboPackSizeIds: ["combo-300"], items: [] }]).size).toBe(0);
  });
});
