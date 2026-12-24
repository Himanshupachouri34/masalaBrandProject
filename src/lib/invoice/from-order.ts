import type { InvoiceOrderInput, InvoiceOrderLine, InvoicePayment } from "./types";

/**
 * Builds the invoice input from a confirmed Order: paid online (2.3), or
 * placed as cash on delivery (2.7).
 *
 * Stubs until other tasks store the data. Each one says what that task
 * must provide:
 * - Cart (2.1): `lines`, each with the product's HSN and the GST rate
 *   stored on the product (F3), and `shippingInclusive`. Until then the
 *   invoice shows one line for the order amount at 5%.
 * - Checkout (2.4): `shippingAddress`, with the pincode and the GST state
 *   code of the shipping address (the place of supply). Until then the
 *   invoice shows a SAMPLE address in Uttar Pradesh.
 * - COD (2.7): when the COD flow moves an order into the "cod_pending"
 *   status (added by 2.3), call `invoiceOrderOnConfirm()` from
 *   `@/lib/invoice`, or pass both statuses to `invoiceIfConfirmed()`, with
 *   `payment: { mode: "cod" }` and `codFeeInclusive`.
 */

export const SAMPLE_ORDER_LINE = "SAMPLE-Test order (line items arrive with the cart, task 2.1)";
export const SAMPLE_BUYER_NAME = "SAMPLE-Test Customer";

export interface ShippingAddress {
  lines: string[];
  pincode: string;
  /** Two-digit GST state code, e.g. "09". */
  stateCode: string;
}

export const SAMPLE_SHIPPING_ADDRESS: ShippingAddress = {
  lines: ["SAMPLE-Address collected at checkout (task 2.4)"],
  pincode: "SAMPLE-204101",
  // Uttar Pradesh, the sample seller's state, so the stub shows CGST + SGST.
  stateCode: "09",
};

/** How the order screen and the invoice name payment methods. */
export const PAYMENT_METHOD_LABELS: Readonly<Record<string, string>> = {
  upi_intent: "UPI app",
  upi_qr: "UPI QR",
  upi_collect: "UPI ID",
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
};

export interface ConfirmedOrder {
  /** ORD-000001, from orderReference(order.number). */
  reference: string;
  /** Everything charged: paid online, or to collect on delivery. */
  amountPaise: number;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  payment: InvoicePayment;
  /** From the cart (2.1). */
  lines?: InvoiceOrderLine[];
  /** From the cart (2.1). */
  shippingInclusive?: number;
  /** From COD (2.7). */
  codFeeInclusive?: number;
  /** From checkout (2.4). */
  shippingAddress?: ShippingAddress;
}

/** Turns the gateway's method ("upi_qr") into the invoice's wording. */
export function prepaidPayment(method: string | null | undefined): InvoicePayment {
  const label = method ? PAYMENT_METHOD_LABELS[method] : undefined;
  return label ? { mode: "prepaid", method: label } : { mode: "prepaid" };
}

export function invoiceInputFromOrder(order: ConfirmedOrder): InvoiceOrderInput {
  const shipping = order.shippingInclusive ?? 0;
  const codFee = order.codFeeInclusive ?? 0;
  const address = order.shippingAddress ?? SAMPLE_SHIPPING_ADDRESS;
  const lines: InvoiceOrderLine[] = order.lines?.length
    ? order.lines
    : [
        {
          description: SAMPLE_ORDER_LINE,
          quantity: 1,
          unitPriceInclusive: order.amountPaise - shipping - codFee,
          gstRate: 5,
        },
      ];

  return {
    orderRef: order.reference,
    buyer: {
      name: order.customerName?.trim() || SAMPLE_BUYER_NAME,
      ...(order.customerEmail?.trim() ? { email: order.customerEmail.trim() } : {}),
      ...(order.customerPhone?.trim() ? { phone: order.customerPhone.trim() } : {}),
      addressLines: address.lines,
      pincode: address.pincode,
      stateCode: address.stateCode,
    },
    lines,
    payment: order.payment,
    ...(shipping > 0 ? { shippingInclusive: shipping } : {}),
    ...(codFee > 0 ? { codFeeInclusive: codFee } : {}),
    // The invoice must add up to exactly what is charged.
    amountPaid: order.amountPaise,
  };
}

export type InvoiceStep =
  | { status: "emailed"; number: string }
  | { status: "already_issued"; number: string }
  | { status: "error" };

type Issue = (
  input: InvoiceOrderInput,
) => Promise<{ invoice: { number: string }; emailed: boolean }>;

/**
 * Issues and emails the invoice for a confirmed order. A failure is logged
 * and reported, never thrown, so it can't break checkout; calling it again
 * later for the same order picks up where it stopped.
 */
export async function invoiceOnConfirm(order: ConfirmedOrder, issue: Issue): Promise<InvoiceStep> {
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

/** For payments (2.3): invoice only when this payment made the order paid. */
export async function invoiceIfPaid(
  change: { becamePaid: boolean },
  order: ConfirmedOrder,
  issue: Issue,
): Promise<InvoiceStep | null> {
  return change.becamePaid ? invoiceOnConfirm(order, issue) : null;
}

/**
 * Order statuses that count as confirmed for the invoice: "paid" (2.3) and
 * "cod_pending", a COD order waiting for its cash (2.3 adds it for the COD
 * flow, 2.7). Kept as plain strings until "cod_pending" is on develop.
 */
export const CONFIRMED_ORDER_STATUSES: readonly string[] = ["paid", "cod_pending"];

export function isConfirmedOrderStatus(status: string): boolean {
  return CONFIRMED_ORDER_STATUSES.includes(status);
}

/**
 * Invoices an order the moment it becomes confirmed: paid online, or placed
 * as COD ("cod_pending"). A COD order that is later marked paid when the
 * cash arrives was already confirmed, so it gets no second invoice.
 */
export async function invoiceIfConfirmed(
  previousStatus: string,
  newStatus: string,
  order: ConfirmedOrder,
  issue: Issue,
): Promise<InvoiceStep | null> {
  const becameConfirmed = isConfirmedOrderStatus(newStatus) && !isConfirmedOrderStatus(previousStatus);
  return becameConfirmed ? invoiceOnConfirm(order, issue) : null;
}
