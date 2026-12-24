import type { ComboDefinition } from "./combo";

/**
 * Which pack sizes make up the starter combo (task 2.2), kept in
 * SiteSetting so admin can change it without a developer:
 *
 *   starterComboSku   = SKU of the combo's own pack size, e.g. SAMPLE-COMBO-300
 *   starterComboParts = "SKU:qty,SKU:qty,SKU:qty", e.g. SAMPLE-HALDI-100:1,...
 *
 * The combo's price is its own pack size's price (F3 admin).
 */
export const COMBO_SETTING_KEYS = {
  sku: "starterComboSku",
  parts: "starterComboParts",
} as const;

/** Reads the combo from settings. Missing or malformed settings mean no combo. */
export function parseComboSettings(rows: Readonly<Record<string, string>>): ComboDefinition[] {
  const sku = rows[COMBO_SETTING_KEYS.sku]?.trim();
  const partsText = rows[COMBO_SETTING_KEYS.parts]?.trim();
  if (!sku || !partsText) return [];
  const components = [];
  for (const entry of partsText.split(",")) {
    const match = /^\s*([^:\s]+)\s*:\s*(\d+)\s*$/.exec(entry);
    if (!match) return [];
    components.push({ skuId: match[1], quantity: Number(match[2]) });
  }
  return [{ comboSkuId: sku, components }];
}
