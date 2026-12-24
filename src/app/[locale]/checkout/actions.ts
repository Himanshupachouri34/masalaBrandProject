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
import { codOption, type CodOption } from "@/lib/checkout/cod";
import { getCodSettings } from "@/lib/checkout/cod-server";
import { orderStarter } from "@/lib/checkout/order-starter";
import type { CartFee, CartLine } from "@/lib/cart/pricing";
import { placeWithStock } from "@/lib/checkout/place";
import { getStockStore } from "@/lib/stock/server";

/** Runs as soon as six digits are typed, before the pay button. */
export async function checkPincodeAction(pincode: unknown): Promise<PincodeAnswer> {
  if (typeof pincode !== "string" || pincode.length > 10) return { status: "invalid" };
  return checkPincodeForCheckout(pincode, getCourier());
}

const linesInput = z
  .array(z.object({ skuId: z.string().min(1).max(100), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }))
  .min(1)
  .max(MAX_CART_LINES);
const methodInput = z.enum(["online", "cod"]);

/**
 * Prices the checkout for the chosen payment method. COD is offered only
 * when admin switched it on and the pincode and order value allow it, and
 * its fee is part of the total shown before the pay button.
 */
async function priceWithMethod(
  lines: CartLine[],
  pincode: string,
  method: "online" | "cod",
): Promise<{ totals: CartTotals; cod: CodOption }> {
  const [base, settings, answer] = await Promise.all([
    priceCartNow(lines),
    getCodSettings(),
    checkPincodeForCheckout(pincode, getCourier()),
  ]);
  const cod = codOption(settings, {
    pincode,
    courierCodAvailable: answer.status === "ok" && answer.codAvailable,
    orderValuePaise: base.subtotalPaise + base.shippingPaise,
  });
  if (method !== "cod" || !cod.offered) return { totals: base, cod };
  const fees: CartFee[] = [{ code: "cod", amountPaise: cod.feePaise }];
  return { totals: await priceCartNow(lines, fees), cod };
}

export async function priceCheckoutAction(input: unknown): Promise<{ totals: CartTotals; cod: CodOption }> {
  const { lines, pincode, method } = z
    .object({ lines: linesInput, pincode: z.string().max(10), method: methodInput })
    .parse(input);
  return priceWithMethod(lines, pincode, method);
}

const startInput = z.object({
  lines: linesInput,
  method: methodInput,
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
  | { status: "cod_unavailable"; totals: CartTotals }
  | { status: "out_of_stock"; skuId: string }
  | { status: "redirect"; url: string }
  | { status: "payment_not_ready" };

/**
 * The pay button. Checks the details and the pincode again, prices the cart
 * again and charges only if the total is the one the shopper was shown.
 */
export async function startCheckoutAction(input: unknown): Promise<StartCheckoutResult> {
  const { lines, method, details: rawDetails, shownTotalPaise, locale, marketingOptIn } = startInput.parse(input);

  const fields = guestDetailsProblems(rawDetails);
  if (fields.length > 0) return { status: "fix_fields", fields };
  const details = guestDetailsSchema.parse(rawDetails);

  const pincode = await checkPincodeForCheckout(details.pincode, getCourier());
  if (pincode.status !== "ok") return { status: "unserviceable", pincode: details.pincode };

  const { totals, cod } = await priceWithMethod(lines, details.pincode, method);
  if (method === "cod" && !cod.offered) return { status: "cod_unavailable", totals };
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
      shippingPaise: totals.shippingPaise,
      codFeePaise: totals.fees.filter((fee) => fee.code === "cod").reduce((sum, fee) => sum + fee.amountPaise, 0),
      cartToken,
      locale,
      paymentMethod: method,
      marketingOptIn,
    }),
  );
  if (started.status === "out_of_stock") return { status: "out_of_stock", skuId: started.refusal.skuId };
  return started.status === "redirect" ? started : { status: "payment_not_ready" };
}
