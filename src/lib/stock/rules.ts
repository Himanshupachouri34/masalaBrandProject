import type { StockLine } from "./types";

/**
 * Checks order lines and merges repeated SKUs, so "2 × 100 g" and
 * "1 × 100 g" in one order are checked as 3 packs against the stock.
 * Throws on a quantity that isn't a whole number of 1 or more.
 */
export function normaliseLines(lines: readonly StockLine[]): StockLine[] {
  const totals = new Map<string, number>();
  for (const { skuId, quantity } of lines) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new RangeError(`Quantity for ${skuId} must be a whole number of 1 or more, got ${quantity}`);
    }
    totals.set(skuId, (totals.get(skuId) ?? 0) + quantity);
  }
  return [...totals].map(([skuId, quantity]) => ({ skuId, quantity }));
}

export type StockState = "in_stock" | "sold_out";

/** A pack size with no stock left is sold out and can't be added or bought. */
export function stockState(available: number): StockState {
  return available > 0 ? "in_stock" : "sold_out";
}

/** Whether `quantity` packs can be bought when `available` are left. */
export function canBuy(available: number, quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= available;
}

/** The most packs a shopper can pick for one SKU (0 when sold out). */
export function maxBuyable(available: number): number {
  return Math.max(0, Math.floor(available));
}
