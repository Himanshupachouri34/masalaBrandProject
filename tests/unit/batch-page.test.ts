import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { formatBatchDate, productName } from "@/lib/batches/format";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

describe("messages", () => {
  it("has the same keys in English and Hindi", () => {
    expect(keys(hi).sort()).toEqual(keys(en).sort());
  });
});

describe("batch dates and names", () => {
  const packDate = new Date("2026-12-04T00:00:00.000Z");

  it("keeps the stored day in both languages", () => {
    expect(formatBatchDate(packDate, "en")).toBe("4 December 2026");
    expect(formatBatchDate(packDate, "hi")).toContain("2026");
    expect(formatBatchDate(packDate, "hi")).toMatch(/4|४/);
  });

  it("picks the product name for the page's language", () => {
    const batch = { productNameEn: "SAMPLE-Haldi (Turmeric)", productNameHi: "SAMPLE-हल्दी" };
    expect(productName(batch, "en")).toBe("SAMPLE-Haldi (Turmeric)");
    expect(productName(batch, "hi")).toBe("SAMPLE-हल्दी");
  });
});
