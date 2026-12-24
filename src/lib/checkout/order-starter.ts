import { getPrisma } from "@/lib/db/prisma";
import type { CheckoutOrder, PaymentStart, PaymentStarter } from "./payment-port";

/**
 * Online payment: creates the order from 2.3 with the guest's details and
 * the locked total, then sends the shopper to 2.3's pay page, which opens
 * the gateway (test mode) for exactly that amount.
 *
 */
export function buildOrderData(order: CheckoutOrder) {
  const { details } = order;
  return {
    amountPaise: order.amountPaise,
    customerName: details.name,
    customerPhone: details.phone,
    customerEmail: details.email,
    shippingAddress: [details.addressLine1, details.addressLine2].filter(Boolean).join(", "),
    shippingCity: details.city,
    shippingState: details.state,
    shippingPincode: details.pincode,
    cartLines: JSON.stringify(order.lines),
    cartToken: order.cartToken,
    locale: order.locale,
    marketingOptIn: order.marketingOptIn,
  };
}

export const orderStarter: PaymentStarter = {
  async start(order): Promise<PaymentStart> {
    if (order.paymentMethod !== "online") return { status: "not_ready" };
    const created = await getPrisma().order.create({ data: buildOrderData(order) });
    return { status: "redirect", url: `/${order.locale}/pay/${created.id}` };
  },
};
