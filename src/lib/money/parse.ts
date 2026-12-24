import type { Paise } from "./gst";

/**
 * Reads a rupee amount typed in admin ("149", "149.5", "₹1,499.00") and
 * returns whole paise. Returns null when it isn't a valid amount.
 */
export function rupeesToPaise(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

/** Paise back to the plain rupee text admin forms show, e.g. 14950 → "149.50". */
export function paiseToRupeesInput(amount: Paise): string {
  return (amount / 100).toFixed(2);
}
