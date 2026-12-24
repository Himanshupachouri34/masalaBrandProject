import { describe, expect, it } from "vitest";
import { packSizeInputSchema, productInputSchema } from "@/lib/catalog/validation";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/money/parse";

describe("rupeesToPaise", () => {
  it("reads rupee amounts as whole paise", () => {
    expect(rupeesToPaise("149")).toBe(14900);
    expect(rupeesToPaise("149.5")).toBe(14950);
    expect(rupeesToPaise("₹1,499.00")).toBe(149900);
    expect(rupeesToPaise(" 0.05 ")).toBe(5);
  });

  it("refuses anything that isn't an amount", () => {
    for (const bad of ["", "abc", "1.234", "-5", "1e3", "12.3.4"]) {
      expect(rupeesToPaise(bad)).toBeNull();
    }
  });

  it("round-trips through the admin form value", () => {
    expect(rupeesToPaise(paiseToRupeesInput(14950))).toBe(14950);
  });
});

const product = {
  slug: "Haldi-Turmeric",
  status: "DRAFT",
  category: "SINGLE",
  nameEn: "Haldi (Turmeric)",
  nameHi: "हल्दी",
  gstRate: "5",
  photoUrl: "",
  labelPhotoUrl: "",
};

describe("productInputSchema", () => {
  it("accepts a minimal product and fills defaults", () => {
    const result = productInputSchema.parse(product);
    expect(result.slug).toBe("haldi-turmeric");
    expect(result.gstRate).toBe(5);
    expect(result.isVeg).toBe(false); // unticked box is absent from the form
    expect(result.sortOrder).toBe(0);
  });

  it("reads a ticked checkbox", () => {
    expect(productInputSchema.parse({ ...product, isVeg: "on" }).isVeg).toBe(true);
  });

  it("needs both names", () => {
    expect(productInputSchema.safeParse({ ...product, nameHi: " " }).success).toBe(false);
  });

  it("refuses odd web address names and GST rates", () => {
    expect(productInputSchema.safeParse({ ...product, slug: "haldi turmeric" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, gstRate: "7" }).success).toBe(false);
  });

  it("refuses photo links that aren't ours or http(s)", () => {
    expect(productInputSchema.safeParse({ ...product, photoUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, photoUrl: "/api/media/abc.png" }).success).toBe(true);
  });
});

describe("packSizeInputSchema", () => {
  const pack = { sku: "SAMPLE-HALDI-100", grams: "100", price: "89", mrp: "99", stock: "10" };

  it("turns rupees into paise", () => {
    const result = packSizeInputSchema.parse(pack);
    expect(result).toMatchObject({ grams: 100, price: 8900, mrp: 9900, stock: 10 });
  });

  it("refuses a price above the MRP", () => {
    const result = packSizeInputSchema.safeParse({ ...pack, price: "120" });
    expect(result.success).toBe(false);
  });

  it("refuses negative stock and fractional grams", () => {
    expect(packSizeInputSchema.safeParse({ ...pack, stock: "-1" }).success).toBe(false);
    expect(packSizeInputSchema.safeParse({ ...pack, grams: "50.5" }).success).toBe(false);
  });

  it("refuses a zero price", () => {
    expect(packSizeInputSchema.safeParse({ ...pack, price: "0" }).success).toBe(false);
  });
});
