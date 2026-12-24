import { routing, type Locale } from "@/i18n/routing";
import { getCourier } from "@/lib/courier";
import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { orderReference } from "@/lib/payments/status";
import { createPrismaOrderEmailStore } from "./prisma-store";
import { sampleInvoiceSource } from "./sample-invoice";
import { sendDispatchEmail, sendOrderConfirmation } from "./send";
import type { OrderEmailDeps, OrderEmailOrder, OrderEmailResult } from "./types";

export type * from "./types";
export { renderConfirmationEmail, renderDispatchEmail } from "./render";
export { sendDispatchEmail, sendOrderConfirmation } from "./send";

export function getOrderEmailDeps(): OrderEmailDeps {
  return {
    store: createPrismaOrderEmailStore(getPrisma()),
    mailer: getMailer(),
    invoices: sampleInvoiceSource,
    siteUrl: getEnv().SITE_URL,
  };
}

function toLocale(value: string): Locale {
  return (routing.locales as readonly string[]).includes(value) ? (value as Locale) : routing.defaultLocale;
}

interface OrderRow {
  id: string;
  number: number;
  amountPaise: number;
  customerEmail: string | null;
  customerName: string | null;
  locale: string;
}

export function toEmailOrder(order: OrderRow): OrderEmailOrder {
  return {
    orderId: order.id,
    reference: orderReference(order.number),
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    amountPaise: order.amountPaise,
    locale: toLocale(order.locale),
  };
}

/** Call when an order becomes paid (task 2.3). Sends the confirmation once. */
export function confirmOrderByEmail(order: OrderRow): Promise<OrderEmailResult> {
  return sendOrderConfirmation(toEmailOrder(order), getOrderEmailDeps());
}

/**
 * Where parcels go until guest checkout (2.4) stores the customer's
 * address on the order. SAMPLE values only.
 */
const SAMPLE_DELIVERY = {
  name: "SAMPLE-Customer",
  phone: "SAMPLE-0000000000",
  lines: ["SAMPLE-Address line 1"],
  pincode: "110001",
  weightGrams: 500,
} as const;

export class DispatchError extends Error {
  constructor(
    message: string,
    readonly code: "not_found" | "not_paid" | "already_dispatched",
  ) {
    super(message);
    this.name = "DispatchError";
  }
}

export interface DispatchResult {
  awb: string;
  email: OrderEmailResult;
}

/**
 * Books a paid order with the courier and sends the dispatch email. Used
 * by the "Dispatch" button in /admin/orders until packing screens exist.
 */
export async function dispatchOrder(orderId: string): Promise<DispatchResult> {
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new DispatchError("Order not found", "not_found");
  if (order.status !== "paid") throw new DispatchError(`Order is ${order.status}, not paid`, "not_paid");
  const already = await prisma.orderEmail.findUnique({
    where: { orderId_kind: { orderId, kind: "dispatch" } },
  });
  if (already) throw new DispatchError("Order was already dispatched", "already_dispatched");

  const emailOrder = toEmailOrder(order);
  const shipment = await getCourier().createShipment({
    orderNumber: emailOrder.reference,
    to: {
      name: order.customerName?.trim() || SAMPLE_DELIVERY.name,
      phone: order.customerPhone?.trim() || SAMPLE_DELIVERY.phone,
      lines: [...SAMPLE_DELIVERY.lines],
      pincode: SAMPLE_DELIVERY.pincode,
    },
    weightGrams: SAMPLE_DELIVERY.weightGrams,
    codAmount: 0,
  });
  const email = await sendDispatchEmail(
    emailOrder,
    { courierName: shipment.courierName, awb: shipment.awb, trackingUrl: shipment.trackingUrl },
    getOrderEmailDeps(),
  );
  return { awb: shipment.awb, email };
}
