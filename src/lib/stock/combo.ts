import { normaliseLines } from "./rules";
import type { StockLine, StockStore, TakeResult } from "./types";

/**
 * The starter combo (task 2.2): one product the shopper buys, made of
 * three masalas. It has no stock of its own. Buying one combo takes one
 * pack (or the set quantity) of each of its three masalas.
 *
 * Its price is the combo product's own price, set in admin like any other
 * product (F3), so it can change without touching this code.
 */
export interface ComboDefinition {
  /** The combo's own SKU, the one shown in the shop and added to the cart. */
  comboSkuId: string;
  /** The masala pack sizes it is made of, and how many of each per combo. */
  components: StockLine[];
}

export const COMBO_SIZE = 3;

/**
 * Throws if a combo isn't three different masalas with whole quantities,
 * or contains itself. Admin should run this before saving a combo.
 */
export function assertValidCombo(combo: ComboDefinition): void {
  const ids = combo.components.map((c) => c.skuId);
  if (ids.length !== COMBO_SIZE || new Set(ids).size !== COMBO_SIZE) {
    throw new Error(`Combo ${combo.comboSkuId} must be made of exactly ${COMBO_SIZE} different masalas`);
  }
  if (ids.includes(combo.comboSkuId)) {
    throw new Error(`Combo ${combo.comboSkuId} can't contain itself`);
  }
  normaliseLines(combo.components); // checks quantities
}

/** Replaces each combo line with its three masalas, times the combo quantity. */
export function expandCombos(
  lines: readonly StockLine[],
  combos: ReadonlyMap<string, ComboDefinition>,
): StockLine[] {
  const expanded: StockLine[] = [];
  for (const line of normaliseLines(lines)) {
    const combo = combos.get(line.skuId);
    if (!combo) {
      expanded.push(line);
      continue;
    }
    for (const part of combo.components) {
      expanded.push({ skuId: part.skuId, quantity: part.quantity * line.quantity });
    }
  }
  return normaliseLines(expanded);
}

/** How many combos can be sold: limited by whichever masala runs out first. */
export function comboAvailable(combo: ComboDefinition, available: ReadonlyMap<string, number>): number {
  return Math.min(
    ...combo.components.map((part) => Math.floor((available.get(part.skuId) ?? 0) / part.quantity)),
  );
}

/**
 * Wraps a StockStore so combos take stock from each of their masalas.
 * Everything else passes straight through, so one order holding a combo
 * and a loose pack of the same masala is checked against the real total.
 */
export class ComboStockStore implements StockStore {
  constructor(
    private readonly base: StockStore,
    private readonly combos: ReadonlyMap<string, ComboDefinition>,
  ) {
    for (const combo of combos.values()) assertValidCombo(combo);
  }

  async take(lines: StockLine[]): Promise<TakeResult> {
    const result = await this.base.take(expandCombos(lines, this.combos));
    if (result.ok) return result;

    // Tell the shopper which item in their cart is short: the combo they
    // picked, not a masala inside it they never saw as a line.
    const ordered = normaliseLines(lines);
    const combo = ordered
      .map((line) => this.combos.get(line.skuId))
      .find((c) => c?.components.some((part) => part.skuId === result.skuId));
    const orderedDirectly = ordered.some((line) => line.skuId === result.skuId);
    if (!combo || orderedDirectly) return result;

    const left = comboAvailable(combo, await this.base.available(combo.components.map((p) => p.skuId)));
    return { ok: false, reason: left === 0 ? "sold_out" : "not_enough", skuId: combo.comboSkuId, available: left };
  }

  async putBack(lines: StockLine[]): Promise<void> {
    await this.base.putBack(expandCombos(lines, this.combos));
  }

  async available(skuIds: string[]): Promise<Map<string, number>> {
    const partIds = skuIds.flatMap((id) => this.combos.get(id)?.components.map((p) => p.skuId) ?? [id]);
    const base = await this.base.available([...new Set(partIds)]);
    const result = new Map<string, number>();
    for (const id of skuIds) {
      const combo = this.combos.get(id);
      if (combo) result.set(id, comboAvailable(combo, base));
      else if (base.has(id)) result.set(id, base.get(id)!);
    }
    return result;
  }
}
