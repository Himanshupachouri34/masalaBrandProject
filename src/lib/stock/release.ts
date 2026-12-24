import { parseCartLines } from "@/lib/cart/lines";
import type { StockStore } from "./types";

/**
 * Gives an order's stock back when its payment fails or is abandoned, and
 * takes it again before a retried payment (task 2.6).
 *
 * Checkout takes the stock before payment (lib/checkout/place.ts). The
 * payment flow (2.3, developer-4, #37) decides *when* to call these and makes
 * sure each order is released at most once (its conditional update on
 * Order.stockReleasedAt). These functions only move the packs.
 */
export interface StockOrderLines {
  id: string;
  /** JSON text of the order's lines, as checkout stored it (Order.cartLines). */
  cartLines: string | null;
}

/** Puts the order's packs back. Returns how many packs went back. */
export async function putBackOrderStock(order: StockOrderLines, store: StockStore): Promise<number> {
  const lines = parseCartLines(order.cartLines);
  if (lines.length === 0) return 0;
  await store.putBack(lines);
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** Takes the order's packs again. ok: false if any of them sold meanwhile (nothing is taken then). */
export async function retakeOrderStock(
  order: StockOrderLines,
  store: StockStore,
): Promise<{ ok: true } | { ok: false; skuId: string }> {
  const lines = parseCartLines(order.cartLines);
  if (lines.length === 0) return { ok: true };
  const taken = await store.take(lines);
  return taken.ok ? { ok: true } : { ok: false, skuId: taken.skuId };
}
