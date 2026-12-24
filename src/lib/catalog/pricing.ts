import type { Paise } from "@/lib/money/gst";

/**
 * Price per 100 g, as the plan defines it: price ÷ grams × 100, rounded to
 * the rupee. Returns whole paise (a multiple of 100).
 */
export function pricePer100g(pricePaise: Paise, grams: number): Paise {
  if (!Number.isInteger(grams) || grams <= 0) {
    throw new RangeError(`grams must be a positive whole number, got ${grams}`);
  }
  const rupeesPer100g = (pricePaise / 100 / grams) * 100;
  return Math.round(rupeesPer100g) * 100;
}

/** How much the customer saves against the MRP, or 0. */
export function savingAgainstMrp(pricePaise: Paise, mrpPaise: Paise): Paise {
  return Math.max(0, mrpPaise - pricePaise);
}
