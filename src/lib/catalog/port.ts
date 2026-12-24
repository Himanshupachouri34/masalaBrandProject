import type { Paise } from "@/lib/money/gst";

/**
 * What the cart needs to know about one pack size it can sell.
 *
 * Task F3 (developer-2) owns the catalogue and fills this in from the
 * database by calling setCartCatalog() with a real implementation. Until
 * then the cart uses the pending catalogue below, which knows no products,
 * so every cart line shows as no longer available.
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
  /**
   * Products (Batch.productSlug) whose current batch must pass its lab tests
   * before this pack can be sold (3.1, canSellBatch). A combo lists each of
   * its masalas. Left out when the catalogue can't tell; then no batch check.
   */
  batchProducts?: readonly string[];
  /**
   * True when one of batchProducts has no lab-tested batch yet: the pack
   * can't be sold and shows as "Coming soon" (not "Sold out"), because every
   * pack sold must have a lab report. Set by the cart's batch check.
   */
  comingSoon?: boolean;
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
