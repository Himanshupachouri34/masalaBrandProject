import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { formatBatchDate, productName } from "@/lib/batches/format";
import { batchHelpHref } from "@/lib/batches/help-link";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

describe("messages", () => {
  it("has the same keys in English and Hindi", () => {
    expect(keys(hi).sort()).toEqual(keys(en).sort());
  });
});

describe("batchHelpHref", () => {
  it("never makes a wa.me link for a sample number", () => {
    expect(batchHelpHref("SAMPLE-919000000000", "batch SAMPLE-X?", "hi")).toBe(
      "/hi/sample-whatsapp?text=batch%20SAMPLE-X%3F",
    );
  });

  it("links a real number to wa.me with the message", () => {
    expect(batchHelpHref("+91 90000 00000", "batch X", "en")).toBe("https://wa.me/919000000000?text=batch%20X");
  });

  it("gives no link without a usable number", () => {
    expect(batchHelpHref(null, "x", "en")).toBeNull();
    expect(batchHelpHref("SAMPLE-", "x", "en")).toBeNull();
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
