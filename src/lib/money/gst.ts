/**
 * Money is always held as whole paise (integers) to avoid rounding drift.
 * ₹149.00 is stored as 14900.
 */
export type Paise = number;

/** Common GST slabs, as percentages. Ground spices are usually 5%. */
export const GST_RATES = [0, 5, 12, 18, 28] as const;
export type GstRate = (typeof GST_RATES)[number];

export interface GstSplit {
  /** Price before tax. */
  taxable: Paise;
  /** Total GST. */
  gst: Paise;
  /** CGST and SGST halves for an intra-state sale (they add up to `gst`). */
  cgst: Paise;
  sgst: Paise;
  /** Tax-inclusive price, as shown to the customer. */
  total: Paise;
}

function assertPaise(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative whole number of paise, got ${value}`);
  }
}

/**
 * Splits a GST-inclusive price (what Indian shops display, e.g. MRP) into
 * the taxable value and the tax. GST is rounded to the nearest paisa; the
 * taxable value takes the remainder so the parts always add up exactly.
 */
export function splitInclusivePrice(inclusive: Paise, rate: GstRate): GstSplit {
  assertPaise(inclusive, "inclusive");
  const gst = Math.round((inclusive * rate) / (100 + rate));
  const cgst = Math.floor(gst / 2);
  return {
    taxable: inclusive - gst,
    gst,
    cgst,
    sgst: gst - cgst,
    total: inclusive,
  };
}

/** Formats paise as Indian rupees, e.g. 14900 → "₹149.00". */
export function formatInr(amount: Paise, locale: "en" | "hi" = "en"): string {
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount / 100);
}
