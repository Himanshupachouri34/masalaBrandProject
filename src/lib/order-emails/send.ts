import { renderConfirmationEmail, renderDispatchEmail } from "./render";
import type {
  OrderEmailDeps,
  OrderEmailKind,
  OrderEmailOrder,
  OrderEmailResult,
  OrderEmailShipment,
} from "./types";
import type { MailMessage } from "@/lib/mail/types";

async function sendOnce(
  order: OrderEmailOrder,
  kind: OrderEmailKind,
  deps: OrderEmailDeps,
  build: () => Promise<Omit<MailMessage, "to">>,
): Promise<OrderEmailResult> {
  const to = order.customerEmail?.trim();
  if (!to) return { status: "no-email" };
  if (!(await deps.store.claim(order.orderId, kind))) return { status: "already-sent" };
  try {
    const { messageId } = await deps.mailer.send({ to, ...(await build()) });
    await deps.store.markSent(order.orderId, kind, messageId);
    return { status: "sent", messageId };
  } catch (error) {
    await deps.store.release(order.orderId, kind);
    throw error;
  }
}

/**
 * The order confirmation, with the invoice attached. Safe to call every
 * time an order is confirmed paid: it sends once per order.
 */
export function sendOrderConfirmation(order: OrderEmailOrder, deps: OrderEmailDeps): Promise<OrderEmailResult> {
  return sendOnce(order, "confirmation", deps, async () => {
    const invoice = await deps.invoices.forOrder(order);
    return {
      ...renderConfirmationEmail(order, deps.siteUrl),
      ...(invoice ? { attachments: [invoice] } : {}),
    };
  });
}

/** The dispatch email with the courier and tracking links. Sends once per order. */
export function sendDispatchEmail(
  order: OrderEmailOrder,
  shipment: OrderEmailShipment,
  deps: OrderEmailDeps,
): Promise<OrderEmailResult> {
  return sendOnce(order, "dispatch", deps, async () => renderDispatchEmail(order, shipment, deps.siteUrl));
}
