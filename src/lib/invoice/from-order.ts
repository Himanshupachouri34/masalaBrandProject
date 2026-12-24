import type { InvoiceOrderInput } from "./types";

/**
 * Builds the invoice input from a paid Order (task 2.3).
 *
 * Until the cart (2.1) stores line items and checkout (2.4) stores the
 * delivery address, an Order only has its amount and customer details, so
 * the invoice shows one line for the whole amount and a SAMPLE address in
 * Uttar Pradesh. Swap these stand-ins for the real lines and address once
 * those tasks land.
 */

/** Stand-ins until 2.1 and 2.4 store real order data. */
export const SAMPLE_ORDER_LINE = "SAMPLE-Test order (line items arrive with the cart, task 2.1)";
export const SAMPLE_BUYER_NAME = "SAMPLE-Test Customer";
export const SAMPLE_BUYER_ADDRESS = "SAMPLE-Address collected at checkout (task 2.4)";
export const SAMPLE_BUYER_PINCODE = "SAMPLE-204101";
/** Uttar Pradesh, the seller's state, so the stand-in shows CGST + SGST. */
export const SAMPLE_BUYER_STATE_CODE = "09";

export interface PaidOrder {
  /** ORD-000001, from orderReference(order.number). */
  reference: string;
  amountPaise: number;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
}

export function invoiceInputFromOrder(order: PaidOrder): InvoiceOrderInput {
  return {
    orderRef: order.reference,
    buyer: {
      name: order.customerName?.trim() || SAMPLE_BUYER_NAME,
      ...(order.customerEmail?.trim() ? { email: order.customerEmail.trim() } : {}),
      ...(order.customerPhone?.trim() ? { phone: order.customerPhone.trim() } : {}),
      addressLines: [SAMPLE_BUYER_ADDRESS],
      pincode: SAMPLE_BUYER_PINCODE,
      stateCode: SAMPLE_BUYER_STATE_CODE,
    },
    lines: [
      {
        description: SAMPLE_ORDER_LINE,
        quantity: 1,
        unitPriceInclusive: order.amountPaise,
        gstRate: 5,
      },
    ],
    // The invoice must add up to exactly what the gateway took.
    amountPaid: order.amountPaise,
  };
}

export type InvoiceStep =
  | { status: "emailed"; number: string }
  | { status: "already_issued"; number: string }
  | { status: "error" };

/**
 * Runs after a payment is recorded. Issues and emails the invoice only when
 * that payment turned the order into a paid one. A failure is logged and
 * reported, never thrown, so it can't break checkout; calling the invoice
 * step again later for the same order picks up where it stopped.
 */
export async function invoiceIfPaid(
  change: { becamePaid: boolean },
  order: PaidOrder,
  issue: (input: InvoiceOrderInput) => Promise<{ invoice: { number: string }; emailed: boolean }>,
): Promise<InvoiceStep | null> {
  if (!change.becamePaid) return null;
  try {
    const outcome = await issue(invoiceInputFromOrder(order));
    return {
      status: outcome.emailed ? "emailed" : "already_issued",
      number: outcome.invoice.number,
    };
  } catch (error) {
    console.error(`GST invoice for order ${order.reference} could not be issued or emailed`, error);
    return { status: "error" };
  }
}
