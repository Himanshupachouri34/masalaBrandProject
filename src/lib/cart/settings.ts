import { readPaise } from "@/lib/settings/values";
import type { Paise } from "@/lib/money/gst";

/** SiteSetting keys for shipping. Admin edits them at /admin/shipping. */
export const SHIPPING_SETTING_KEYS = {
  freeShippingThreshold: "freeShippingThresholdPaise",
  shippingFee: "shippingFeePaise",
} as const;

export interface ShippingSettings {
  /** Order value (GST included) from which shipping is free. null: no free shipping. */
  freeShippingThresholdPaise: Paise | null;
  /** Shipping charged below the threshold. */
  shippingFeePaise: Paise;
  /** True when either value is still a seeded sample. */
  sample: boolean;
}

/**
 * Builds shipping settings from SiteSetting rows. A missing or broken value
 * never invents a price: no free-shipping bar, and no shipping fee.
 */
export function parseShippingSettings(rows: Readonly<Record<string, string>>): ShippingSettings {
  const threshold = readPaise(rows[SHIPPING_SETTING_KEYS.freeShippingThreshold]);
  const fee = readPaise(rows[SHIPPING_SETTING_KEYS.shippingFee]);
  return {
    freeShippingThresholdPaise: threshold && threshold.value > 0 ? threshold.value : null,
    shippingFeePaise: fee?.value ?? 0,
    sample: Boolean(threshold?.sample || fee?.sample),
  };
}
