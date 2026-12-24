import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { batchCodeForDisplay, batchCodeFromPath, isValidBatchCode } from "@/lib/batches/code";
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

describe("batchCodeFromPath (QA: codes in the address)", () => {
  it("decodes percent-escapes before trimming and upper-casing", () => {
    expect(batchCodeFromPath("%20sample-haldi-2612-01%20")).toBe("SAMPLE-HALDI-2612-01");
    expect(batchCodeFromPath("SAMPLE-HALDI-2612-01")).toBe("SAMPLE-HALDI-2612-01");
  });

  it("shows a code with an inner space as typed, and still rejects it", () => {
    const code = batchCodeFromPath("sample%20haldi");
    expect(code).toBe("SAMPLE HALDI");
    expect(isValidBatchCode(code)).toBe(false);
  });

  it("doesn't throw on a malformed escape", () => {
    expect(batchCodeFromPath("%E0%A4%A")).toBe("%E0%A4%A");
    expect(isValidBatchCode(batchCodeFromPath("%E0%A4%A"))).toBe(false);
  });

  it("shortens very long codes for display", () => {
    expect(batchCodeForDisplay("A".repeat(80))).toBe(`${"A".repeat(60)}…`);
    expect(batchCodeForDisplay("SAMPLE-B001")).toBe("SAMPLE-B001");
  });
});
