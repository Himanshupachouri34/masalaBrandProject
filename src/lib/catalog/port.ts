import type { Paise } from "@/lib/money/gst";

/**
 * What the cart needs to know about one pack size it can sell.
 *
 * The app plugs in db-catalog.ts (F3's tables) from lib/cart/server.ts.
 * Tests pass their own items.
 */
export interface SellableItem {
  skuId: string;
  productName: { en: string; hi: string };
  /** Pack size as shown, such as "100 g". */
  packLabel: string;
  /** Price per pack, GST included, in paise. */
  unitPricePaise: Paise;
  /** Packs that can still be bought (combos: limited by their masalas, see lib/stock). */
  available: number;
}

export interface CartCatalog {
  /** Looks up pack sizes by id. Ids it doesn't know are left out of the map. */
  findSellable(skuIds: readonly string[]): Promise<Map<string, SellableItem>>;
}

const pendingCatalog: CartCatalog = {
  async findSellable() {
    return new Map();
  },
};

let current: CartCatalog = pendingCatalog;

export function getCartCatalog(): CartCatalog {
  return current;
}

/** Called once by the catalogue (F3) to plug in the database lookup. */
export function setCartCatalog(catalog: CartCatalog): void {
  current = catalog;
}
