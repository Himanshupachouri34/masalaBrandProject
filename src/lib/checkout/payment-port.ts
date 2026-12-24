import type { Paise } from "@/lib/money/gst";
import type { CartLine } from "@/lib/cart/pricing";
import type { GuestDetails } from "./guest";

/**
 * Where checkout hands over to payment. Task 2.3 (developer-4) implements
 * this with the gateway in test mode and calls setPaymentStarter(). Until
 * then checkout stops at a clear "not ready" step and charges nothing.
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
  /**
   * "cod": no gateway. 2.3 creates the order unpaid, sends the 6-digit
   * confirmation code (lib/checkout/cod.ts) and holds dispatch until it is
   * entered (canDispatch).
   */
  paymentMethod: "online" | "cod";
  /** True only if the shopper ticked the 4.3 marketing box themselves. */
  marketingOptIn: boolean;
}

export type PaymentStart =
  | { status: "redirect"; url: string }
  | { status: "not_ready" };

export interface PaymentStarter {
  start(order: CheckoutOrder): Promise<PaymentStart>;
}

const pending: PaymentStarter = {
  async start() {
    return { status: "not_ready" };
  },
};

let current: PaymentStarter = pending;

export function getPaymentStarter(): PaymentStarter {
  return current;
}

export function setPaymentStarter(starter: PaymentStarter): void {
  current = starter;
}
