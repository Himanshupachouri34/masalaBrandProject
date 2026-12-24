import type { GstRate, Paise } from "@/lib/money/gst";

/**
 * What the invoice needs to know about a paid order.
 *
 * develop has no Order model yet (it comes with task 2.3, and products with
 * F3), so the invoice takes this plain shape. 2.3 maps its order onto it
 * and calls `invoiceConfirmedOrder()` once an order is confirmed.
 */
export interface InvoiceOrderInput {
  /** The order's own reference; one invoice per order. */
  orderRef: string;
  buyer: InvoiceBuyer;
  lines: InvoiceOrderLine[];
  /** How the order is paid: online (2.3) or cash on delivery (2.7). */
  payment: InvoicePayment;
  /** Shipping, GST-inclusive, as charged at checkout. */
  shippingInclusive?: Paise;
  /** COD fee, GST-inclusive; printed as its own line. COD orders only. */
  codFeeInclusive?: Paise;
  /**
   * If given, the invoice total must equal this: what the gateway took for
   * a prepaid order, or what the courier collects for a COD order.
   */
  amountPaid?: Paise;
}

export type InvoicePayment =
  | { mode: "prepaid"; /** e.g. "UPI", "Card"; omitted when unknown. */ method?: string }
  | { mode: "cod" };

export interface InvoiceBuyer {
  name: string;
  /** Guest checkout may have no email; the seller's copy is always sent. */
  email?: string;
  phone?: string;
  addressLines: string[];
  pincode: string;
  /**
   * Two-digit GST state code of the shipping address, e.g. "09". It is the
   * place of supply, so it decides CGST + SGST or IGST.
   */
  stateCode: string;
}

export interface InvoiceOrderLine {
  description: string;
  /** The product's HSN code; falls back to the seller's default when missing. */
  hsn?: string;
  quantity: number;
  /** GST-inclusive price of one unit, in paise. */
  unitPriceInclusive: Paise;
  /** The GST rate stored on the product (F3); the cart (2.1) passes it on. */
  gstRate: GstRate;
}

/** The seller's details printed on every invoice (from SiteSetting). */
export interface SellerDetails {
  legalName: string;
  addressLines: string[];
  stateCode: string;
  gstin: string;
  fssai: string;
  invoicePrefix: string;
  defaultHsn: string;
  /** Every invoice email is copied here, so the shop keeps a copy. */
  copyEmail: string;
  /** GST rate on shipping and the COD fee (SAMPLE 5% in the dummy build). */
  chargesGstRate: GstRate;
}

export interface InvoiceLine {
  index: number;
  description: string;
  hsn: string;
  quantity: number;
  unitPriceInclusive: Paise;
  gstRate: GstRate;
  taxable: Paise;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  total: Paise;
}

export interface InvoiceTotals {
  taxable: Paise;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  gst: Paise;
  total: Paise;
}

/**
 * Everything printed on one invoice. Stored as a snapshot with the invoice,
 * so a resend or reprint shows exactly what was issued, even after prices
 * or seller details change.
 */
export interface InvoiceDocument {
  number: string;
  financialYear: string;
  sequence: number;
  /** ISO 8601 timestamp. */
  issuedAt: string;
  orderRef: string;
  /** True while seller identifiers are SAMPLE- placeholders. */
  sample: boolean;
  seller: SellerDetails;
  buyer: InvoiceBuyer;
  placeOfSupply: { code: string; name: string };
  /** Same state: CGST + SGST. Different state: IGST. */
  intraState: boolean;
  payment: { mode: InvoicePayment["mode"]; label: string };
  lines: InvoiceLine[];
  totals: InvoiceTotals;
}
