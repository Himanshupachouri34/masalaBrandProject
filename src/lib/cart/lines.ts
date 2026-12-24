import type { CartLine } from "./pricing";

/** Most packs of one item a single cart line may hold. */
export const MAX_LINE_QUANTITY = 20;
/** Most different items a cart may hold. */
export const MAX_CART_LINES = 30;

/**
 * Reads a stored cart and drops anything malformed, so a broken or edited
 * browser value can never reach pricing as a bad quantity.
 */
export function parseCartLines(raw: string | null | undefined): CartLine[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines: CartLine[] = [];
  for (const entry of data) {
    if (typeof entry !== "object" || entry === null) continue;
    const { skuId, quantity } = entry as Record<string, unknown>;
    if (typeof skuId !== "string" || skuId.length === 0 || skuId.length > 100) continue;
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) continue;
    if (lines.some((line) => line.skuId === skuId)) continue;
    lines.push({ skuId, quantity: Math.min(quantity, MAX_LINE_QUANTITY) });
    if (lines.length === MAX_CART_LINES) break;
  }
  return lines;
}

/** Adds packs of an item, or more of one already in the cart. */
export function withAdded(lines: readonly CartLine[], skuId: string, quantity = 1): CartLine[] {
  const existing = lines.find((line) => line.skuId === skuId);
  if (existing) return withQuantity(lines, skuId, existing.quantity + quantity);
  if (lines.length >= MAX_CART_LINES) return [...lines];
  return [...lines, { skuId, quantity: Math.min(Math.max(1, quantity), MAX_LINE_QUANTITY) }];
}

/** Sets an item's quantity. 0 or less removes it. */
export function withQuantity(lines: readonly CartLine[], skuId: string, quantity: number): CartLine[] {
  if (quantity < 1) return withoutItem(lines, skuId);
  return lines.map((line) =>
    line.skuId === skuId ? { skuId, quantity: Math.min(Math.floor(quantity), MAX_LINE_QUANTITY) } : line,
  );
}

export function withoutItem(lines: readonly CartLine[], skuId: string): CartLine[] {
  return lines.filter((line) => line.skuId !== skuId);
}
