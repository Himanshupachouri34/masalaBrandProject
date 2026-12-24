/**
 * Stock for each sellable pack size (a "SKU": one product in one pack size).
 *
 * Task 2.6 owns the rules; task F3 owns where stock is stored. Checkout code
 * talks to a StockStore and never touches the stock column directly, so the
 * in-memory store used in tests and the database store behave the same way.
 */

/** One line of an order: how many packs of one SKU. */
export interface StockLine {
  skuId: string;
  quantity: number;
}

export type StockRefusal = {
  ok: false;
  /** "sold_out": none left. "not_enough": some left, but fewer than asked. */
  reason: "sold_out" | "not_enough" | "unknown_sku";
  skuId: string;
  /** Packs still available for that SKU (0 when sold out or unknown). */
  available: number;
};

export type TakeResult = { ok: true } | StockRefusal;

export interface StockStore {
  /**
   * Takes stock for every line of one order, or for none of them.
   *
   * Must be safe when two orders arrive at the same moment: if only one
   * pack is left, exactly one of two orders for it succeeds and the other
   * is refused. Never lets stock go below zero.
   */
  take(lines: StockLine[]): Promise<TakeResult>;

  /** Puts stock back, for an order that was cancelled or whose payment failed. */
  putBack(lines: StockLine[]): Promise<void>;

  /** Packs available now, per SKU. Unknown SKUs are left out of the map. */
  available(skuIds: string[]): Promise<Map<string, number>>;
}
