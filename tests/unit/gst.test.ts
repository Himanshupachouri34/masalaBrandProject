import { describe, expect, it } from "vitest";
import { formatInr, splitInclusivePrice } from "@/lib/money/gst";

describe("splitInclusivePrice", () => {
  it("splits a 5% GST-inclusive price", () => {
    // ₹105.00 including 5% GST = ₹100.00 + ₹5.00
    expect(splitInclusivePrice(10500, 5)).toEqual({
      taxable: 10000,
      gst: 500,
      cgst: 250,
      sgst: 250,
      total: 10500,
    });
  });

  it("always adds back up to the inclusive price", () => {
    for (const price of [1, 99, 14900, 23999, 100001]) {
      const split = splitInclusivePrice(price, 5);
      expect(split.taxable + split.gst).toBe(price);
      expect(split.cgst + split.sgst).toBe(split.gst);
    }
  });

  it("puts the odd paisa on SGST", () => {
    const split = splitInclusivePrice(14900, 5); // GST = 709.52… → 710
    expect(split.gst).toBe(710);
    expect(split.cgst).toBe(355);
    expect(split.sgst).toBe(355);
  });

  it("handles 0% GST", () => {
    expect(splitInclusivePrice(5000, 0).gst).toBe(0);
  });

  it("rejects fractional or negative paise", () => {
    expect(() => splitInclusivePrice(10.5, 5)).toThrow(RangeError);
    expect(() => splitInclusivePrice(-1, 5)).toThrow(RangeError);
  });
});

describe("formatInr", () => {
  it("formats paise as rupees with Indian grouping", () => {
    expect(formatInr(14900)).toBe("₹149.00");
    expect(formatInr(12345600)).toBe("₹1,23,456.00");
  });
});
