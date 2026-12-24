import { readPaise } from "@/lib/settings/values";
import { GST_RATES, type GstRate, type Paise } from "@/lib/money/gst";

/** SiteSetting keys for shipping. Admin edits them at /admin/shipping. */
export const SHIPPING_SETTING_KEYS = {
  freeShippingThreshold: "freeShippingThresholdPaise",
  shippingFee: "shippingFeePaise",
  /**
   * One GST rate for goods, shipping and fees in the dummy build (5%). The
   * same key the GST invoice (2.5, #30) reads for shipping and the COD fee, so
   * changing it in admin moves the cart and the invoice together.
   */
  gstRate: "invoiceChargesGstRate",
} as const;

/** Ground spices are usually 5%; used when the setting is missing or not a GST slab. */
export const DEFAULT_GST_RATE: GstRate = 5;

export interface ShippingSettings {
  /** Order value (GST included) from which shipping is free. null: no free shipping. */
  freeShippingThresholdPaise: Paise | null;
  /** Shipping charged below the threshold. */
  shippingFeePaise: Paise;
  /** GST rate in every price, shipping and fee shown (all GST-inclusive). */
  gstRatePercent: GstRate;
  /** True when any value is still a seeded sample. */
  sample: boolean;
}

/**
 * Builds shipping settings from SiteSetting rows. A missing or broken value
 * never invents a price: no free-shipping bar, and no shipping fee.
 */
export function parseShippingSettings(rows: Readonly<Record<string, string>>): ShippingSettings {
  const threshold = readPaise(rows[SHIPPING_SETTING_KEYS.freeShippingThreshold]);
  const fee = readPaise(rows[SHIPPING_SETTING_KEYS.shippingFee]);
  const rate = readPaise(rows[SHIPPING_SETTING_KEYS.gstRate]);
  const gstRatePercent = (GST_RATES as readonly number[]).includes(rate?.value ?? -1)
    ? (rate!.value as GstRate)
    : DEFAULT_GST_RATE;
  return {
    freeShippingThresholdPaise: threshold && threshold.value > 0 ? threshold.value : null,
    shippingFeePaise: fee?.value ?? 0,
    gstRatePercent,
    sample: Boolean(threshold?.sample || fee?.sample || rate?.sample),
  };
}
