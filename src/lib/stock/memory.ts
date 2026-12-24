import { normaliseLines } from "./rules";
import type { StockLine, StockStore, TakeResult } from "./types";

/**
 * Stock held in memory. Used by tests and as the reference for how the
 * database store must behave (see ./README.md).
 *
 * `take` checks and updates stock in one step with no await in between, so
 * two orders racing for the last pack can't both pass the check.
 */
export class InMemoryStockStore implements StockStore {
  private readonly stock: Map<string, number>;

  constructor(initial: Record<string, number> = {}) {
    for (const [skuId, quantity] of Object.entries(initial)) {
      if (!Number.isInteger(quantity) || quantity < 0) {
        throw new RangeError(`Stock for ${skuId} must be a whole number of 0 or more`);
      }
    }
    this.stock = new Map(Object.entries(initial));
  }

  async take(lines: StockLine[]): Promise<TakeResult> {
    const wanted = normaliseLines(lines);
    for (const { skuId, quantity } of wanted) {
      const available = this.stock.get(skuId);
      if (available === undefined) {
        return { ok: false, reason: "unknown_sku", skuId, available: 0 };
      }
      if (available < quantity) {
        return { ok: false, reason: available === 0 ? "sold_out" : "not_enough", skuId, available };
      }
    }
    for (const { skuId, quantity } of wanted) {
      this.stock.set(skuId, this.stock.get(skuId)! - quantity);
    }
    return { ok: true };
  }

  async putBack(lines: StockLine[]): Promise<void> {
    for (const { skuId, quantity } of normaliseLines(lines)) {
      const current = this.stock.get(skuId);
      if (current === undefined) {
        throw new Error(`Unknown SKU ${skuId}`);
      }
      this.stock.set(skuId, current + quantity);
    }
  }

  async available(skuIds: string[]): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    for (const skuId of skuIds) {
      const value = this.stock.get(skuId);
      if (value !== undefined) result.set(skuId, value);
    }
    return result;
  }
}
