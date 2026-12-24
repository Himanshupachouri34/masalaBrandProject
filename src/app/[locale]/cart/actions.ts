"use server";

import { z } from "zod";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import type { CartTotals } from "@/lib/cart/pricing";
import { priceCartNow } from "@/lib/cart/server";

const cartInput = z
  .array(
    z.object({
      skuId: z.string().min(1).max(100),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  )
  .max(MAX_CART_LINES);

/** Prices the shopper's cart. The browser sends ids and quantities only. */
export async function priceCartAction(lines: unknown): Promise<CartTotals> {
  return priceCartNow(cartInput.parse(lines));
}
