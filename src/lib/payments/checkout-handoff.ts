import { getPrisma } from "@/lib/db/prisma";
import type { Paise } from "@/lib/money/gst";

/**
 * The handoff from checkout (task 2.4) to payment (task 2.3).
 *
 * Checkout collects the guest's details, re-prices the cart and locks the
 * total, then calls `startPaymentForCheckout()`. This creates the order and
 * returns the pay page to send the shopper to. The pay page then opens the
 * gateway (Razorpay test mode, or the mock without keys).
 *
 * For 2.4: `checkoutPaymentStarter` has the same shape as the
 * `PaymentStarter` port in your `src/lib/checkout/payment-port.ts`, so the
 * port can use it as its default instead of the "not ready" stub:
 *
 *   import { checkoutPaymentStarter } from "@/lib/payments/checkout-handoff";
 *   let current: PaymentStarter = checkoutPaymentStarter;
 */

/** What checkout hands over. Matches 2.4's `CheckoutOrder`. */
export interface CheckoutHandoffInput {
  details: { name: string; phone: string; email: string };
  /** The locked total. The payment charges exactly this, never a recalculation. */
  amountPaise: Paise;
  /** Reopens this cart (for the 2.8 reminder link). */
  cartToken: string;
  locale: "en" | "hi";
  /** Cart lines. Stored on the order once F3's order items land (not yet). */
  lines?: unknown[];
  marketingOptIn?: boolean;
}

export type CheckoutHandoffResult = { status: "redirect"; url: string };

/** The one database write the handoff needs, so tests can stand in for it. */
export interface HandoffDeps {
  createOrder(data: {
    amountPaise: Paise;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    cartToken: string;
    locale: "en" | "hi";
  }): Promise<{ id: string }>;
}

const prismaDeps: HandoffDeps = {
  createOrder: (data) => getPrisma().order.create({ data, select: { id: true } }),
};

/** Lowest and highest amounts the gateway takes in one payment, in paise. */
export const MIN_PAYMENT_PAISE = 100; // ₹1, Razorpay's minimum
export const MAX_PAYMENT_PAISE = 10_000_000; // ₹1,00,000, well above any masala order

export async function startPaymentForCheckout(
  input: CheckoutHandoffInput,
  deps: HandoffDeps = prismaDeps,
): Promise<CheckoutHandoffResult> {
  const { amountPaise } = input;
  if (!Number.isInteger(amountPaise) || amountPaise < MIN_PAYMENT_PAISE || amountPaise > MAX_PAYMENT_PAISE) {
    throw new RangeError(`Checkout total must be ₹1 to ₹1,00,000 in whole paise, got ${amountPaise}`);
  }
  if (!input.cartToken) {
    throw new Error("Checkout must hand over the cart token");
  }

  const order = await deps.createOrder({
    amountPaise,
    customerName: input.details.name,
    customerPhone: input.details.phone,
    customerEmail: input.details.email,
    cartToken: input.cartToken,
    locale: input.locale,
  });

  return { status: "redirect", url: payPagePath(input.locale, order.id) };
}

/** The pay page for an order, in the shopper's language. */
export function payPagePath(locale: "en" | "hi", orderId: string): string {
  return `/${locale}/pay/${encodeURIComponent(orderId)}`;
}

/** Same shape as 2.4's `PaymentStarter`. */
export const checkoutPaymentStarter = {
  start: (order: CheckoutHandoffInput) => startPaymentForCheckout(order),
};
