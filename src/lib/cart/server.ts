import { createDbCartCatalog } from "@/lib/catalog/db-catalog";
import { getCartCatalog, setCartCatalog } from "@/lib/catalog/port";
import { getPrisma } from "@/lib/db/prisma";
import { getStockStore } from "@/lib/stock/server";
import { createPrismaSavedCartStore, type SavedCartStore } from "./saved-cart";
import { type CartFee, type CartLine, type CartTotals, priceCart } from "./pricing";
import { parseShippingSettings, SHIPPING_SETTING_KEYS, type ShippingSettings } from "./settings";

// The cart reads F3's catalogue (published pack sizes), with stock from the
// same store checkout takes it from, so the cart and checkout always agree.
setCartCatalog(createDbCartCatalog(getPrisma(), getStockStore));

/** Server only: reads the shipping settings admin has set. */
export async function getShippingSettings(): Promise<ShippingSettings> {
  const rows = await getPrisma().siteSetting.findMany({
    where: { key: { in: Object.values(SHIPPING_SETTING_KEYS) } },
  });
  return parseShippingSettings(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}

/**
 * Server only: prices a cart from the live catalogue and settings. Used by
 * the cart page and again at the pay step, with the same inputs.
 */
export async function priceCartNow(lines: CartLine[], fees: CartFee[] = []): Promise<CartTotals> {
  const [items, shipping] = await Promise.all([
    getCartCatalog().findSellable(lines.map((line) => line.skuId)),
    getShippingSettings(),
  ]);
  return priceCart(lines, items, shipping, fees);
}

/** Server only: saved carts, for links that reopen a cart (see token.ts). */
export function getSavedCartStore(): SavedCartStore {
  return createPrismaSavedCartStore(getPrisma());
}
