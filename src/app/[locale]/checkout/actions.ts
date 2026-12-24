"use server";

import { z } from "zod";
import { getCourier } from "@/lib/courier";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import { lockTotal, type CartTotals } from "@/lib/cart/pricing";
import { getSavedCartStore, priceCartNow } from "@/lib/cart/server";
import {
  checkPincodeForCheckout,
  guestDetailsProblems,
  guestDetailsSchema,
  type GuestField,
  type PincodeAnswer,
} from "@/lib/checkout/guest";
import { orderStarter } from "@/lib/checkout/order-starter";
import { placeWithStock } from "@/lib/checkout/place";
import { getStockStore } from "@/lib/stock/server";

/** Runs as soon as six digits are typed, before the pay button. */
export async function checkPincodeAction(pincode: unknown): Promise<PincodeAnswer> {
  if (typeof pincode !== "string" || pincode.length > 10) return { status: "invalid" };
  return checkPincodeForCheckout(pincode, getCourier());
}

const startInput = z.object({
  lines: z
    .array(z.object({ skuId: z.string().min(1).max(100), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }))
    .min(1)
    .max(MAX_CART_LINES),
  details: z.record(z.string(), z.unknown()),
  shownTotalPaise: z.number().int().min(0),
  locale: z.enum(["en", "hi"]),
  marketingOptIn: z.boolean().default(false),
});

export type StartCheckoutResult =
  | { status: "fix_fields"; fields: GuestField[] }
  | { status: "unserviceable"; pincode: string }
  | { status: "total_changed"; totals: CartTotals }
  | { status: "cannot_checkout" }
  | { status: "out_of_stock"; skuId: string }
  | { status: "redirect"; url: string }
  | { status: "payment_not_ready" };

/**
 * The pay button. Checks the details and the pincode again, prices the cart
 * again and charges only if the total is the one the shopper was shown.
 */
export async function startCheckoutAction(input: unknown): Promise<StartCheckoutResult> {
  const { lines, details: rawDetails, shownTotalPaise, locale, marketingOptIn } = startInput.parse(input);

  const fields = guestDetailsProblems(rawDetails);
  if (fields.length > 0) return { status: "fix_fields", fields };
  const details = guestDetailsSchema.parse(rawDetails);

  const pincode = await checkPincodeForCheckout(details.pincode, getCourier());
  if (pincode.status !== "ok") return { status: "unserviceable", pincode: details.pincode };

  const totals = await priceCartNow(lines);
  const lock = lockTotal(shownTotalPaise, totals);
  if (!lock.ok) {
    return lock.reason === "changed" ? { status: "total_changed", totals } : { status: "cannot_checkout" };
  }

  // Stock is taken after the total is locked and before payment, and put
  // back if the hand-over to payment doesn't go ahead (2.6).
  const cartToken = await getSavedCartStore().save(lines);
  const started = await placeWithStock(await getStockStore(), lines, () =>
    orderStarter.start({
      lines,
      details,
      amountPaise: lock.chargePaise,
      cartToken,
      locale,
      marketingOptIn,
    }),
  );
  if (started.status === "out_of_stock") return { status: "out_of_stock", skuId: started.refusal.skuId };
  return started.status === "redirect" ? started : { status: "payment_not_ready" };
}
