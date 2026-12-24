import { getPrisma } from "@/lib/db/prisma";
import { orderReference } from "@/lib/payments/status";
import { newCodCode, startCodConfirmation } from "./cod";
import { getCodCodeSender } from "./cod-mail";
import type { CheckoutOrder, PaymentStart, PaymentStarter } from "./payment-port";

/**
 * Hands a checked-out cart to an order (task 2.3's Order model).
 *
 * Online: creates the order with the guest's details and the locked total,
 * then sends the shopper to 2.3's pay page, which opens the gateway (test
 * mode) for exactly that amount.
 *
 * Cash on delivery (2.7): creates the order with status "cod_pending" (which
 * counts as confirmed for stock, invoice and emails), emails a 6-digit code to
 * the shopper (Mailpit), and sends them to /[locale]/cod/<order id> to enter
 * it. Dispatch waits until the code is entered (canDispatch).
 */
export function buildOrderData(order: CheckoutOrder) {
  const { details } = order;
  return {
    amountPaise: order.amountPaise,
    shippingPaise: order.shippingPaise,
    codFeePaise: order.codFeePaise,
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
    paymentMethod: order.paymentMethod,
    // A COD order is confirmed when placed ("cod_pending", 2.3's enum value);
    // an online order stays "pending" until it is paid.
    ...(order.paymentMethod === "cod" ? { status: COD_PENDING_STATUS } : {}),
  };
}

/** Order status for a placed COD order (2.3's OrderStatus enum). */
export const COD_PENDING_STATUS = "cod_pending" as const;

async function placeCodOrder(order: CheckoutOrder): Promise<PaymentStart> {
  const prisma = getPrisma();
  const code = newCodCode();
  const placed = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({ data: buildOrderData(order) });
    const confirmation = startCodConfirmation(created.id, code);
    // The hash is salted with the order id, so it is written just after the
    // order exists, in the same transaction.
    await tx.order.update({ where: { id: created.id }, data: { codCodeHash: confirmation.codeHash } });
    return created;
  });

  try {
    await getCodCodeSender().send(
      { email: order.details.email, name: order.details.name, locale: order.locale },
      orderReference(placed.number),
      code,
    );
  } catch (error) {
    // The order stands; the confirm page can send the code again.
    console.error(`COD code email for ${orderReference(placed.number)} could not be sent`, error);
  }
  return { status: "redirect", url: `/${order.locale}/cod/${placed.id}` };
}

export const orderStarter: PaymentStarter = {
  async start(order): Promise<PaymentStart> {
    if (order.paymentMethod === "cod") return placeCodOrder(order);
    const created = await getPrisma().order.create({ data: buildOrderData(order) });
    return { status: "redirect", url: `/${order.locale}/pay/${created.id}` };
  },
};
