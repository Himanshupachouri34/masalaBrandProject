import type { SellableItem } from "@/lib/catalog/port";
import { type GstRate, type Paise, splitInclusivePrice } from "@/lib/money/gst";
import type { ShippingSettings } from "./settings";

/** What the shopper's cart holds: only what they added, nothing else. */
export interface CartLine {
  skuId: string;
  quantity: number;
}

/** A charge shown before the pay button, such as the COD fee (task 2.7). */
export interface CartFee {
  code: string;
  amountPaise: Paise;
}

export type CartProblem =
  | { kind: "unavailable"; skuId: string }
  | { kind: "sold_out"; skuId: string }
  /** No lab-tested batch yet (3.1): can't be bought, shown as "Coming soon". */
  | { kind: "coming_soon"; skuId: string }
  | { kind: "not_enough"; skuId: string; available: number };

export interface PricedLine {
  skuId: string;
  quantity: number;
  item: SellableItem;
  lineTotalPaise: Paise;
}

export interface FreeShippingProgress {
  thresholdPaise: Paise;
  /** How much more to add for free shipping. 0 once reached. */
  remainingPaise: Paise;
  reached: boolean;
  /** 0 to 100, for the progress bar. */
  percent: number;
}

/** GST inside the total, shown before the pay button. All prices are GST-inclusive. */
export interface GstIncluded {
  ratePercent: GstRate;
  onItemsPaise: Paise;
  onShippingPaise: Paise;
  onFeesPaise: Paise;
  totalPaise: Paise;
}

export interface CartTotals {
  lines: PricedLine[];
  problems: CartProblem[];
  subtotalPaise: Paise;
  shippingPaise: Paise;
  fees: CartFee[];
  /** Everything the shopper pays: items, shipping and every fee. */
  totalPaise: Paise;
  /** The GST inside totalPaise: same rate on items, shipping and fees. */
  gst: GstIncluded;
  freeShipping: FreeShippingProgress | null;
  /** True when the values come from seeded samples, so the page shows a Sample tag. */
  sample: boolean;
  /** Checkout is allowed only for a non-empty cart with no problems. */
  canCheckout: boolean;
}

export function freeShippingProgress(
  subtotalPaise: Paise,
  thresholdPaise: Paise | null,
): FreeShippingProgress | null {
  if (thresholdPaise === null || thresholdPaise <= 0) return null;
  const remainingPaise = Math.max(0, thresholdPaise - subtotalPaise);
  return {
    thresholdPaise,
    remainingPaise,
    reached: remainingPaise === 0,
    percent: Math.min(100, Math.floor((subtotalPaise / thresholdPaise) * 100)),
  };
}

function assertQuantity(line: CartLine): void {
  if (!Number.isInteger(line.quantity) || line.quantity < 1) {
    throw new RangeError(`Quantity for ${line.skuId} must be a whole number of 1 or more`);
  }
}

/**
 * Prices a cart from the catalogue and the shipping settings. The same
 * function runs for the cart page and again at the pay step, so the total
 * the shopper sees is the total they pay (see lockTotal).
 *
 * Lines that can't be bought are reported as problems and left out of the
 * total; checkout stays closed until the shopper fixes them.
 */
export function priceCart(
  cart: readonly CartLine[],
  items: ReadonlyMap<string, SellableItem>,
  shipping: ShippingSettings,
  fees: readonly CartFee[] = [],
): CartTotals {
  const merged = new Map<string, number>();
  for (const line of cart) {
    assertQuantity(line);
    merged.set(line.skuId, (merged.get(line.skuId) ?? 0) + line.quantity);
  }

  const lines: PricedLine[] = [];
  const problems: CartProblem[] = [];
  for (const [skuId, quantity] of merged) {
    const item = items.get(skuId);
    if (!item) {
      problems.push({ kind: "unavailable", skuId });
      continue;
    }
    if (item.comingSoon) {
      problems.push({ kind: "coming_soon", skuId });
      continue;
    }
    if (item.available <= 0) {
      problems.push({ kind: "sold_out", skuId });
      continue;
    }
    if (quantity > item.available) {
      problems.push({ kind: "not_enough", skuId, available: item.available });
    }
    lines.push({ skuId, quantity, item, lineTotalPaise: item.unitPricePaise * quantity });
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  const freeShipping = freeShippingProgress(subtotalPaise, shipping.freeShippingThresholdPaise);
  const shippingPaise = lines.length === 0 || freeShipping?.reached ? 0 : shipping.shippingFeePaise;
  const feeTotal = fees.reduce((sum, fee) => sum + fee.amountPaise, 0);
  const rate = shipping.gstRatePercent;
  const gstOf = (paise: Paise) => splitInclusivePrice(paise, rate).gst;
  // GST is worked out per line and per charge, then added up, exactly as the
  // GST invoice does (2.5), so "Includes GST" always matches the invoice.
  const onItemsPaise = lines.reduce((sum, line) => sum + gstOf(line.lineTotalPaise), 0);
  const onShippingPaise = gstOf(shippingPaise);
  const onFeesPaise = fees.reduce((sum, fee) => sum + gstOf(fee.amountPaise), 0);

  return {
    lines,
    problems,
    subtotalPaise,
    shippingPaise,
    fees: [...fees],
    totalPaise: subtotalPaise + shippingPaise + feeTotal,
    gst: {
      ratePercent: rate,
      onItemsPaise,
      onShippingPaise,
      onFeesPaise,
      totalPaise: onItemsPaise + onShippingPaise + onFeesPaise,
    },
    freeShipping,
    sample: shipping.sample,
    canCheckout: lines.length > 0 && problems.length === 0,
  };
}

export type LockResult =
  | { ok: true; chargePaise: Paise }
  | { ok: false; reason: "changed"; shownPaise: Paise; newTotalPaise: Paise }
  | { ok: false; reason: "cannot_checkout" };

/**
 * The total never changes after the pay button.
 *
 * The page sends back the total it showed next to the pay button. The pay
 * step prices the cart again; if the fresh total differs by even a paisa
 * (a price or fee changed in admin meanwhile), nothing is charged and the
 * shopper sees the new total before paying. Payment (task 2.3) charges
 * `chargePaise` and nothing else.
 */
export function lockTotal(shownTotalPaise: Paise, fresh: CartTotals): LockResult {
  if (!fresh.canCheckout) return { ok: false, reason: "cannot_checkout" };
  if (fresh.totalPaise !== shownTotalPaise) {
    return { ok: false, reason: "changed", shownPaise: shownTotalPaise, newTotalPaise: fresh.totalPaise };
  }
  return { ok: true, chargePaise: fresh.totalPaise };
}
