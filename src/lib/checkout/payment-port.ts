import type { Paise } from "@/lib/money/gst";
import type { CartLine } from "@/lib/cart/pricing";
import type { GuestDetails } from "./guest";

/**
 * Where checkout hands over to payment. order-starter.ts implements it with
 * the order and pay page from task 2.3.
 *
 * `amountPaise` is the locked total from lockTotal(): the payment must
 * charge exactly this, never a re-calculated amount.
 */
export interface CheckoutOrder {
  lines: CartLine[];
  details: GuestDetails;
  amountPaise: Paise;
  /** Random token that reopens this cart (for the 2.8 reminder link). */
  cartToken: string;
  locale: "en" | "hi";
  /** True only if the shopper ticked the 4.3 marketing box themselves. */
  marketingOptIn: boolean;
}

export type PaymentStart =
  | { status: "redirect"; url: string }
  | { status: "not_ready" };

export interface PaymentStarter {
  start(order: CheckoutOrder): Promise<PaymentStart>;
}
