import { describe, expect, it } from "vitest";
import { parseComboSettings } from "@/lib/stock";

describe("starter combo contents from settings", () => {
  it("reads the combo SKU and its three parts", () => {
    expect(
      parseComboSettings({
        starterComboSku: "SAMPLE-COMBO-300",
        starterComboParts: "SAMPLE-HALDI-100:1, SAMPLE-MIRCH-100:1, SAMPLE-DHANIYA-100:1",
      }),
    ).toEqual([
      {
        comboSkuId: "SAMPLE-COMBO-300",
        components: [
          { skuId: "SAMPLE-HALDI-100", quantity: 1 },
          { skuId: "SAMPLE-MIRCH-100", quantity: 1 },
          { skuId: "SAMPLE-DHANIYA-100", quantity: 1 },
        ],
      },
    ]);
  });

  it("means no combo when missing or malformed", () => {
    expect(parseComboSettings({})).toEqual([]);
    expect(parseComboSettings({ starterComboSku: "X", starterComboParts: "A:1,B" })).toEqual([]);
  });
});
