import { describe, expect, it } from "vitest";
import { missingLabelFields, REQUIRED_LABEL_FIELDS, type LabelFields } from "@/lib/catalog/label-rules";
import { SAMPLE_LABEL, SAMPLE_PRODUCTS } from "../../prisma/seed";

const complete: LabelFields = Object.fromEntries(
  REQUIRED_LABEL_FIELDS.map(([field]) => [field, "SAMPLE-x"]),
) as unknown as LabelFields;

describe("missingLabelFields", () => {
  it("passes a complete label with a pack size", () => {
    expect(missingLabelFields(complete, 1)).toEqual([]);
  });

  it("names each empty required field", () => {
    for (const [field, label] of REQUIRED_LABEL_FIELDS) {
      expect(missingLabelFields({ ...complete, [field]: "  " }, 1)).toEqual([label]);
    }
  });

  it("needs a pack size for net quantity and MRP", () => {
    expect(missingLabelFields(complete, 0)).toEqual([
      "At least one pack size (net quantity and MRP)",
    ]);
  });

  it("lets every seeded product be published", () => {
    for (const { packs, ...product } of SAMPLE_PRODUCTS) {
      expect(missingLabelFields({ ...product, ...SAMPLE_LABEL }, packs.length), product.slug).toEqual([]);
    }
  });
});
