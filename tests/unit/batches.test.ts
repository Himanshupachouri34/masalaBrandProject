import { describe, expect, it } from "vitest";
import { isValidBatchCode, normalizeBatchCode } from "@/lib/batches/code";
import { looksLikePdf } from "@/lib/batches/pdf";
import { READY_NEEDS_REPORT_MESSAGE, statusProblem } from "@/lib/batches/rules";
import { parseBatchCode, parseBatchFields } from "@/lib/batches/schema";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const validFields = {
  productSlug: "sample-haldi",
  productNameEn: "SAMPLE-Haldi (Turmeric)",
  productNameHi: "SAMPLE-हल्दी",
  rawLot: "SAMPLE-LOT-1",
  supplier: "SAMPLE-Supplier A",
  originEn: "SAMPLE-Hathras",
  originHi: "SAMPLE-हाथरस",
  grindDate: "2026-12-02",
  packDate: "2026-12-04",
  bestBefore: "2027-12-03",
  pesticideResult: "WITHIN_LIMITS",
  ethyleneOxideResult: "NOT_DETECTED",
  status: "DRAFT",
};

describe("batch codes", () => {
  it("normalizes what people type", () => {
    expect(normalizeBatchCode("  sample haldi 2612-01 ")).toBe("SAMPLE-HALDI-2612-01");
  });

  it("accepts URL-safe codes only", () => {
    expect(isValidBatchCode("SAMPLE-HALDI-2612-01")).toBe(true);
    expect(isValidBatchCode("AB")).toBe(false);
    expect(isValidBatchCode("SAMPLE--B001")).toBe(false);
    expect(isValidBatchCode("SAMPLE/B001")).toBe(false);
    expect(isValidBatchCode("-SAMPLE")).toBe(false);
    expect(isValidBatchCode("A".repeat(41))).toBe(false);
  });

  it("explains a bad code on the admin form", () => {
    expect(parseBatchCode("sample b001")).toEqual({ ok: true, data: "SAMPLE-B001" });
    const bad = parseBatchCode("??");
    expect(bad.ok).toBe(false);
  });
});

describe("ready to sell needs a report PDF (3.1 acceptance)", () => {
  it("refuses ready to sell without a report", () => {
    expect(statusProblem("READY_TO_SELL", false)).toBe(READY_NEEDS_REPORT_MESSAGE);
  });

  it("allows ready to sell with a report, and drafts either way", () => {
    expect(statusProblem("READY_TO_SELL", true)).toBeNull();
    expect(statusProblem("DRAFT", false)).toBeNull();
  });
});

describe("parseBatchFields", () => {
  it("reads a valid form, with dates at midnight UTC", () => {
    const result = parseBatchFields(form(validFields));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.packDate.toISOString()).toBe("2026-12-04T00:00:00.000Z");
      expect(result.data.status).toBe("DRAFT");
    }
  });

  it("flags missing fields", () => {
    const result = parseBatchFields(form({ ...validFields, supplier: "  " }));
    expect(result).toEqual({ ok: false, fieldErrors: { supplier: "Required" } });
  });

  it("checks the order of the dates", () => {
    const result = parseBatchFields(form({ ...validFields, packDate: "2026-12-01", bestBefore: "2026-11-30" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.packDate).toMatch(/before the grind date/);
      expect(result.fieldErrors.bestBefore).toMatch(/after the pack date/);
    }
  });

  it("rejects unknown result values", () => {
    const result = parseBatchFields(form({ ...validFields, pesticideResult: "PASS" }));
    expect(result.ok).toBe(false);
  });
});

describe("looksLikePdf", () => {
  it("checks the file's first bytes, not its name", () => {
    expect(looksLikePdf(new TextEncoder().encode("%PDF-1.4\n..."))).toBe(true);
    expect(looksLikePdf(new TextEncoder().encode("<html>"))).toBe(false);
    expect(looksLikePdf(new Uint8Array())).toBe(false);
  });
});
