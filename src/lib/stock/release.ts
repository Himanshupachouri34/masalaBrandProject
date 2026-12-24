import { parseCartLines } from "@/lib/cart/lines";
import type { StockStore } from "./types";

/**
 * Gives an order's stock back when its payment fails or is abandoned
 * (task 2.6). Checkout takes the stock before payment (see
 * lib/checkout/place.ts); this undoes that for an order that won't be paid.
 *
 * Safe to call more than once for the same order: `claimRelease` must mark
 * the order as released atomically and return false if it already was, so
 * two failed attempts never give the same packs back twice.
 *
 * If the shopper later retries and pays a released order, call
 * reclaimOrderStock() first: the packs may have sold meanwhile.
 */
export interface StockOrder {
  id: string;
  /** JSON text of the order's lines, as checkout stored it (Order.cartLines). */
  cartLines: string | null;
}

export interface ReleaseDeps {
  store: StockStore;
  /** Marks the order released; false if it already was. */
  claimRelease(orderId: string): Promise<boolean>;
}

export type ReleaseResult = { status: "released"; packs: number } | { status: "already_released" } | { status: "no_lines" };

export async function releaseOrderStock(order: StockOrder, deps: ReleaseDeps): Promise<ReleaseResult> {
  const lines = parseCartLines(order.cartLines);
  if (lines.length === 0) return { status: "no_lines" };
  if (!(await deps.claimRelease(order.id))) return { status: "already_released" };
  await deps.store.putBack(lines);
  return { status: "released", packs: lines.reduce((sum, line) => sum + line.quantity, 0) };
}

export interface ReclaimDeps {
  store: StockStore;
  /** Clears the released mark; false if the order wasn't released. */
  claimReclaim(orderId: string): Promise<boolean>;
  /** Puts the released mark back if the stock couldn't be taken again. */
  undoReclaim(orderId: string): Promise<void>;
}

export type ReclaimResult = { status: "reclaimed" } | { status: "not_released" } | { status: "out_of_stock"; skuId: string };

/** Takes a released order's stock again before a retried payment. */
export async function reclaimOrderStock(order: StockOrder, deps: ReclaimDeps): Promise<ReclaimResult> {
  const lines = parseCartLines(order.cartLines);
  if (!(await deps.claimReclaim(order.id))) return { status: "not_released" };
  const taken = await deps.store.take(lines);
  if (!taken.ok) {
    await deps.undoReclaim(order.id);
    return { status: "out_of_stock", skuId: taken.skuId };
  }
  return { status: "reclaimed" };
}
