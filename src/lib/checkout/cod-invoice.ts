import { gstStateNameToCode } from "./gst-state";
import type { ConfirmedOrder } from "@/lib/invoice/from-order";
import { isOrderConfirmed, orderReference, type OrderStatus } from "@/lib/payments/status";

/** The order fields the COD invoice needs. */
export interface CodInvoiceOrderRow {
  number: number;
  status: OrderStatus;
  amountPaise: number;
  shippingPaise: number;
  codFeePaise: number;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingPincode: string | null;
}

/**
 * Builds the GST invoice input (2.5, #30) for a confirmed COD order: payment
 * mode "cod", with the COD fee and shipping on their own lines. Item lines
 * stay the invoice's stub until F3 stores order lines with prices.
 * Returns null if the order isn't confirmed (isOrderConfirmed).
 */
export function codConfirmedOrder(order: CodInvoiceOrderRow): ConfirmedOrder | null {
  if (!isOrderConfirmed(order.status)) return null;
  const stateCode = order.shippingState ? gstStateNameToCode(order.shippingState) : null;
  const address =
    stateCode && order.shippingAddress && order.shippingPincode
      ? {
          lines: [order.shippingAddress, order.shippingCity].filter((line): line is string => Boolean(line)),
          pincode: order.shippingPincode,
          stateCode,
        }
      : undefined;
  return {
    reference: orderReference(order.number),
    amountPaise: order.amountPaise,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    payment: { mode: "cod" },
    ...(order.shippingPaise > 0 ? { shippingInclusive: order.shippingPaise } : {}),
    ...(order.codFeePaise > 0 ? { codFeeInclusive: order.codFeePaise } : {}),
    ...(address ? { shippingAddress: address } : {}),
  };
}
