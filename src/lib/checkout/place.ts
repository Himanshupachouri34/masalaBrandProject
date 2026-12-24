import type { CartLine } from "@/lib/cart/pricing";
import type { StockRefusal, StockStore } from "@/lib/stock/types";
import type { PaymentStart } from "./payment-port";

export type PlaceResult = PaymentStart | { status: "out_of_stock"; refusal: StockRefusal };

/**
 * Takes the stock for an order, then hands over to payment. Runs after
 * lockTotal(), so the total is already the one the shopper saw.
 *
 * If the stock can't be taken, nothing is created and nothing is charged.
 * If the hand-over fails or doesn't go ahead (COD not ready, an error), the
 * stock is put back, so a failed checkout never holds packs.
 */
export async function placeWithStock(
  store: StockStore,
  lines: CartLine[],
  start: () => Promise<PaymentStart>,
): Promise<PlaceResult> {
  const taken = await store.take(lines);
  if (!taken.ok) return { status: "out_of_stock", refusal: taken };
  let started: PaymentStart;
  try {
    started = await start();
  } catch (error) {
    await store.putBack(lines);
    throw error;
  }
  if (started.status !== "redirect") await store.putBack(lines);
  return started;
}
