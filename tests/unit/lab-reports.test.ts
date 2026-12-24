import { describe, expect, it } from "vitest";
import { groupReportsByProduct } from "@/lib/batches/reports";

const row = (code: string, productSlug: string, productNameEn: string, packDate: string) => ({
  code,
  productSlug,
  productNameEn,
  productNameHi: `${productNameEn}-hi`,
  packDate: new Date(`${packDate}T00:00:00.000Z`),
});

describe("groupReportsByProduct (3.4 acceptance: by product and date, newest first)", () => {
  it("groups by product and puts each product's newest batch first", () => {
    const groups = groupReportsByProduct([
      row("SAMPLE-HALDI-2611-01", "sample-haldi", "SAMPLE-Haldi", "2026-11-06"),
      row("SAMPLE-HING-2612-01", "sample-hing", "SAMPLE-Hing", "2026-12-09"),
      row("SAMPLE-HALDI-2612-01", "sample-haldi", "SAMPLE-Haldi", "2026-12-04"),
      row("SAMPLE-HALDI-2612-02", "sample-haldi", "SAMPLE-Haldi", "2026-12-04"),
    ]);
    expect(groups.map((group) => group.productSlug)).toEqual(["sample-haldi", "sample-hing"]);
    expect(groups[0].batches.map((batch) => batch.code)).toEqual([
      "SAMPLE-HALDI-2612-01",
      "SAMPLE-HALDI-2612-02",
      "SAMPLE-HALDI-2611-01",
    ]);
  });

  it("handles no reports", () => {
    expect(groupReportsByProduct([])).toEqual([]);
  });
});
