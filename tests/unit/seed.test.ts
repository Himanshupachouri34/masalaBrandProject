import { describe, expect, it } from "vitest";
import { packSizeInputSchema, productInputSchema } from "@/lib/catalog/validation";
import { paiseToRupeesInput } from "@/lib/money/parse";
import { isSampleValue } from "@/lib/sample";
import {
  SAMPLE_COMBO_ITEMS,
  SAMPLE_LABEL,
  SAMPLE_ORDERS,
  SAMPLE_PAGES,
  SAMPLE_PRODUCTS,
  SAMPLE_SETTINGS,
} from "../../prisma/seed";

// Every text value in the seed must be findable with a search for SAMPLE.
function textValues(record: object): Array<[string, string]> {
  return Object.entries(record).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
}

// Fields that are identifiers or links, not values shown as data.
const NOT_DATA = new Set(["slug", "category", "labelPhotoUrl", "photoUrl"]);

describe("seed data", () => {
  // Real values on purpose: Uttar Pradesh's GST state code, and the invoice
  // number prefix, which is the word SAMPLE itself (task 2.5).
  const NOT_PLACEHOLDERS = new Set(["invoiceSellerStateCode", "invoiceNumberPrefix"]);

  it("marks every setting as SAMPLE, in its value or its key", () => {
    for (const [key, value] of textValues(SAMPLE_SETTINGS)) {
      if (NOT_PLACEHOLDERS.has(key)) continue;
      expect(isSampleValue(value) || isSampleValue(key), key).toBe(true);
    }
  });

  it("makes the starter combo one pack each of haldi, mirch and dhaniya", () => {
    const skus = SAMPLE_PRODUCTS.flatMap((p) => p.packs.map((pack) => pack.sku));
    expect(SAMPLE_COMBO_ITEMS.map((i) => i.sku)).toEqual(["SAMPLE-HALDI-100", "SAMPLE-MIRCH-100", "SAMPLE-DHANIYA-100"]);
    for (const item of SAMPLE_COMBO_ITEMS) {
      expect(skus, item.sku).toContain(item.sku);
      expect(item.comboSlug).toBe("sample-starter-combo");
      expect(item.quantity).toBe(1);
    }
  });

  it("stores the free-shipping amount where the cart reads it", () => {
    expect(SAMPLE_SETTINGS.freeShippingThresholdPaise).toBe("SAMPLE-49900");
  });

  it("marks every sample order's text as SAMPLE", () => {
    for (const order of SAMPLE_ORDERS) {
      expect(isSampleValue(order.providerOrderId)).toBe(true);
      expect(isSampleValue(order.payment.providerPaymentId)).toBe(true);
    }
  });

  it("uses a WhatsApp number that can't be a real Indian mobile", () => {
    const digits = SAMPLE_SETTINGS.whatsappNumber.replace(/\D/g, "");
    expect(digits).toBe("910000000000");
  });

  it("marks every product text, label field and SKU as SAMPLE", () => {
    for (const product of SAMPLE_PRODUCTS) {
      for (const [key, value] of textValues(product)) {
        if (NOT_DATA.has(key)) continue;
        expect(isSampleValue(value), `${product.slug}.${key}`).toBe(true);
      }
      for (const pack of product.packs) {
        expect(isSampleValue(pack.sku), pack.sku).toBe(true);
      }
    }
    for (const [key, value] of textValues(SAMPLE_LABEL)) {
      if (NOT_DATA.has(key)) continue;
      expect(isSampleValue(value), key).toBe(true);
    }
  });

  it("marks every content page as SAMPLE", () => {
    for (const page of SAMPLE_PAGES) {
      for (const [key, value] of textValues(page)) {
        if (key === "slug") continue;
        expect(isSampleValue(value), `${page.slug}.${key}`).toBe(true);
      }
    }
  });

  it("has 8 products plus the starter combo, with unique slugs and SKUs", () => {
    expect(SAMPLE_PRODUCTS.filter((p) => p.category !== "COMBO")).toHaveLength(8);
    expect(SAMPLE_PRODUCTS.filter((p) => p.category === "COMBO")).toHaveLength(1);
    const slugs = SAMPLE_PRODUCTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const skus = SAMPLE_PRODUCTS.flatMap((p) => p.packs.map((s) => s.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("would pass the admin form rules", () => {
    for (const { packs, ...product } of SAMPLE_PRODUCTS) {
      const asForm = { ...product, ...SAMPLE_LABEL, status: "PUBLISHED", gstRate: "5", isVeg: "on" };
      expect(productInputSchema.safeParse(asForm).success, product.slug).toBe(true);
      for (const pack of packs) {
        const result = packSizeInputSchema.safeParse({
          sku: pack.sku,
          grams: String(pack.grams),
          price: paiseToRupeesInput(pack.pricePaise),
          mrp: paiseToRupeesInput(pack.mrpPaise),
          stock: String(pack.stock),
        });
        expect(result.success, pack.sku).toBe(true);
      }
    }
  });

  it("keeps the slugs the batch branches use", () => {
    const slugs = SAMPLE_PRODUCTS.map((p) => p.slug);
    expect(slugs).toEqual(expect.arrayContaining(["sample-haldi", "sample-hing", "sample-mirch"]));
  });
});
