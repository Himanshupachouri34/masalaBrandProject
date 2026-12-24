import type { Paise } from "@/lib/money/gst";

/**
 * Reads an amount an admin typed in rupees ("499", "499.5", "499.50") as
 * whole paise. Returns null for anything else, including negatives.
 */
export function rupeesToPaise(input: string): Paise | null {
  const text = input.trim().replace(/^₹\s*/, "").replace(/,/g, "");
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Shows paise as a plain rupee amount for an admin form field, e.g. 49950 → "499.50". */
export function paiseToRupeesInput(paise: Paise): string {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return rest === 0 ? String(rupees) : `${rupees}.${String(rest).padStart(2, "0")}`;
}
