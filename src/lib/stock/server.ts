import { getPrisma } from "@/lib/db/prisma";
import { ComboStockStore } from "./combo";
import { COMBO_SETTING_KEYS, parseComboSettings } from "./combo-settings";
import { createDbStockStore } from "./db-store";
import type { StockStore } from "./types";

/**
 * Server only: the stock store checkout uses. Pack sizes come from F3's
 * table; the starter combo takes one of each of its masalas (2.2).
 */
export async function getStockStore(): Promise<StockStore> {
  const prisma = getPrisma();
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: Object.values(COMBO_SETTING_KEYS) } } });
  const combos = parseComboSettings(Object.fromEntries(rows.map((row) => [row.key, row.value])));
  return new ComboStockStore(createDbStockStore(prisma), new Map(combos.map((c) => [c.comboSkuId, c])));
}
