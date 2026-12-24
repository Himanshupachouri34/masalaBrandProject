import { describe, expect, it } from "vitest";
import { pricePer100g, savingAgainstMrp } from "@/lib/catalog/pricing";

describe("pricePer100g", () => {
  it("is price ÷ grams × 100, rounded to the rupee", () => {
    expect(pricePer100g(6900, 100)).toBe(6900); // ₹69 for 100 g
    expect(pricePer100g(12900, 200)).toBe(6500); // ₹64.50 → ₹65
    expect(pricePer100g(7900, 10)).toBe(79000); // ₹79 for 10 g → ₹790
    expect(pricePer100g(17900, 25)).toBe(71600); // ₹716
    expect(pricePer100g(29900, 500)).toBe(6000); // ₹59.80 → ₹60
  });

  it("rounds half a rupee up", () => {
    expect(pricePer100g(14900, 200)).toBe(7500); // ₹74.50 → ₹75
  });

  it("refuses zero or fractional grams", () => {
    expect(() => pricePer100g(100, 0)).toThrow(RangeError);
    expect(() => pricePer100g(100, 1.5)).toThrow(RangeError);
  });
});

describe("savingAgainstMrp", () => {
  it("is the gap to the MRP, never negative", () => {
    expect(savingAgainstMrp(6900, 7900)).toBe(1000);
    expect(savingAgainstMrp(7900, 7900)).toBe(0);
    expect(savingAgainstMrp(8000, 7900)).toBe(0);
  });
});
