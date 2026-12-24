import { getPrisma } from "@/lib/db/prisma";
import type { ComboDefinition } from "@/lib/stock/combo";

/**
 * Combo contents (ComboItem rows) as 2.2's ComboDefinition, keyed by the
 * combo's own pack size (the SKU the shopper adds to the cart). A combo
 * with more than one pack size gets the same contents for each.
 */

export interface ComboRow {
  comboPackSizeIds: string[];
  items: Array<{ packSizeId: string; quantity: number }>;
}

export function toComboDefinitions(rows: ComboRow[]): Map<string, ComboDefinition> {
  const combos = new Map<string, ComboDefinition>();
  for (const row of rows) {
    if (row.items.length === 0) continue;
    const components = row.items.map((item) => ({ skuId: item.packSizeId, quantity: item.quantity }));
    for (const comboSkuId of row.comboPackSizeIds) {
      combos.set(comboSkuId, { comboSkuId, components });
    }
  }
  return combos;
}

/** Every combo product's contents, ready for ComboStockStore / expandCombos. */
export async function loadComboDefinitions(): Promise<Map<string, ComboDefinition>> {
  const combos = await getPrisma().product.findMany({
    where: { category: "COMBO" },
    select: {
      packSizes: { select: { id: true } },
      comboItems: { select: { packSizeId: true, quantity: true } },
    },
  });
  return toComboDefinitions(
    combos.map((c) => ({ comboPackSizeIds: c.packSizes.map((p) => p.id), items: c.comboItems })),
  );
}
