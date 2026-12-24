import { describe, expect, it } from "vitest";
import { financialYearOf, formatInvoiceNumber } from "@/lib/invoice/number";

describe("financialYearOf", () => {
  it("runs April to March", () => {
    expect(financialYearOf(new Date("2026-12-24T09:00:00Z"))).toEqual({
      label: "2026-27",
      short: "2627",
    });
    expect(financialYearOf(new Date("2027-02-10T09:00:00Z")).label).toBe("2026-27");
  });

  it("changes year at midnight on 1 April in Indian time, not UTC", () => {
    // 23:59:59 IST on 31 March 2026
    expect(financialYearOf(new Date("2026-03-31T18:29:59Z")).label).toBe("2025-26");
    // 00:00:00 IST on 1 April 2026 (still 31 March in UTC)
    expect(financialYearOf(new Date("2026-03-31T18:30:00Z")).label).toBe("2026-27");
  });

  it("wraps the century", () => {
    expect(financialYearOf(new Date("2099-06-01T00:00:00Z"))).toEqual({
      label: "2099-00",
      short: "9900",
    });
  });
});

describe("formatInvoiceNumber", () => {
  it("fills the 16-character limit with the sample prefix", () => {
    const number = formatInvoiceNumber("SAMPLE", "2627", 1);
    expect(number).toBe("SAMPLE/2627/0001");
    expect(number).toHaveLength(16);
  });

  it("pads to at most 6 digits with a short prefix", () => {
    expect(formatInvoiceNumber("HM", "2627", 42)).toBe("HM/2627/000042");
  });

  it("refuses a sequence that would break the 16-character limit", () => {
    expect(formatInvoiceNumber("SAMPLE", "2627", 9999)).toBe("SAMPLE/2627/9999");
    expect(() => formatInvoiceNumber("SAMPLE", "2627", 10000)).toThrow(/16 characters/);
  });

  it("refuses bad prefixes and sequences", () => {
    expect(() => formatInvoiceNumber("SAM PLE", "2627", 1)).toThrow(RangeError);
    expect(() => formatInvoiceNumber("AB/CD", "2627", 1)).toThrow(RangeError);
    expect(() => formatInvoiceNumber("TOOLONGPREFIX", "2627", 1)).toThrow(/too long/);
    expect(() => formatInvoiceNumber("SAMPLE", "2627", 0)).toThrow(RangeError);
    expect(() => formatInvoiceNumber("SAMPLE", "26-27", 1)).toThrow(RangeError);
  });
});
