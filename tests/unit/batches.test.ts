import { describe, expect, it } from "vitest";
import { isValidBatchCode, normalizeBatchCode } from "@/lib/batches/code";
import { looksLikePdf } from "@/lib/batches/pdf";
import {
  canSellBatch,
  decideStatus,
  FAILED_NEEDS_REASON_MESSAGE,
  READY_NEEDS_PASSING_RESULTS_MESSAGE,
  READY_NEEDS_REPORT_MESSAGE,
} from "@/lib/batches/rules";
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
  failureReason: "",
};

describe("batch codes", () => {
  it("trims and upper-cases what people type", () => {
    expect(normalizeBatchCode("  sample-haldi-2612-01 ")).toBe("SAMPLE-HALDI-2612-01");
  });

  it("accepts URL-safe codes only", () => {
    expect(isValidBatchCode("SAMPLE-HALDI-2612-01")).toBe(true);
    expect(isValidBatchCode("AB")).toBe(false);
    expect(isValidBatchCode("SAMPLE--B001")).toBe(false);
    expect(isValidBatchCode("SAMPLE/B001")).toBe(false);
    expect(isValidBatchCode("-SAMPLE")).toBe(false);
    expect(isValidBatchCode("A".repeat(40))).toBe(true);
    expect(isValidBatchCode("A".repeat(41))).toBe(false);
    expect(isValidBatchCode("SAMPLE HALDI")).toBe(false);
  });

  it("explains a bad code on the admin form", () => {
    expect(parseBatchCode(" sample-b001 ")).toEqual({ ok: true, data: "SAMPLE-B001" });
    expect(parseBatchCode("??").ok).toBe(false);
    expect(parseBatchCode("sample b001").ok).toBe(false);
  });
});

const passing = { pesticideResult: "WITHIN_LIMITS", ethyleneOxideResult: "NOT_DETECTED" } as const;

describe("ready to sell needs a report PDF (3.1 acceptance)", () => {
  it("refuses ready to sell without a report", () => {
    expect(decideStatus({ ...passing, status: "READY_TO_SELL", failureReason: "", hasReportPdf: false })).toEqual({
      ok: false,
      field: "status",
      message: READY_NEEDS_REPORT_MESSAGE,
    });
  });

  it("allows ready to sell with a report, and drafts either way", () => {
    expect(decideStatus({ ...passing, status: "READY_TO_SELL", failureReason: "", hasReportPdf: true })).toMatchObject({
      ok: true,
      status: "READY_TO_SELL",
      failureReason: null,
    });
    expect(decideStatus({ ...passing, status: "DRAFT", failureReason: "", hasReportPdf: false })).toMatchObject({
      ok: true,
      status: "DRAFT",
    });
  });
});

describe("ready to sell needs passing results (Senior Developer's review)", () => {
  it.each([
    { pesticideResult: "NOT_TESTED", ethyleneOxideResult: "NOT_DETECTED" },
    { pesticideResult: "WITHIN_LIMITS", ethyleneOxideResult: "NOT_TESTED" },
    { pesticideResult: "NOT_TESTED", ethyleneOxideResult: "NOT_TESTED" },
  ] as const)("refuses ready to sell with $pesticideResult / $ethyleneOxideResult", (results) => {
    expect(decideStatus({ ...results, status: "READY_TO_SELL", failureReason: "", hasReportPdf: true })).toEqual({
      ok: false,
      field: "status",
      message: READY_NEEDS_PASSING_RESULTS_MESSAGE,
    });
  });

  it("still lets an untested batch be a draft", () => {
    expect(
      decideStatus({
        pesticideResult: "NOT_TESTED",
        ethyleneOxideResult: "NOT_TESTED",
        status: "DRAFT",
        failureReason: "",
        hasReportPdf: true,
      }),
    ).toMatchObject({ ok: true, status: "DRAFT" });
  });
});

describe("failed lab results (Tech Lead rule)", () => {
  it("makes a batch with pesticides above limits FAILED, whatever was picked", () => {
    expect(
      decideStatus({
        pesticideResult: "ABOVE_LIMITS",
        ethyleneOxideResult: "NOT_DETECTED",
        status: "READY_TO_SELL",
        failureReason: "",
        hasReportPdf: true,
      }),
    ).toEqual({ ok: true, status: "FAILED", failureReason: "Pesticide residues above FSSAI limits", autoFailed: true });
  });

  it("keeps the admin's reason, and covers ethylene oxide", () => {
    expect(
      decideStatus({
        pesticideResult: "ABOVE_LIMITS",
        ethyleneOxideResult: "DETECTED",
        status: "DRAFT",
        failureReason: "  Retest booked  ",
        hasReportPdf: false,
      }),
    ).toMatchObject({ status: "FAILED", failureReason: "Retest booked" });
    expect(
      decideStatus({
        pesticideResult: "WITHIN_LIMITS",
        ethyleneOxideResult: "DETECTED",
        status: "DRAFT",
        failureReason: "",
        hasReportPdf: false,
      }),
    ).toMatchObject({ status: "FAILED", failureReason: "Ethylene oxide detected" });
  });

  it("needs a reason when an admin marks a batch failed by hand", () => {
    expect(decideStatus({ ...passing, status: "FAILED", failureReason: " ", hasReportPdf: true })).toEqual({
      ok: false,
      field: "failureReason",
      message: FAILED_NEEDS_REASON_MESSAGE,
    });
  });

  it("only ready batches can be sold", () => {
    expect(canSellBatch("READY_TO_SELL")).toBe(true);
    expect(canSellBatch("FAILED")).toBe(false);
    expect(canSellBatch("DRAFT")).toBe(false);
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
