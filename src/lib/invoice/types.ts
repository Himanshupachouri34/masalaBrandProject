import type { GstRate, Paise } from "@/lib/money/gst";

/**
 * What the invoice needs to know about a paid order.
 *
 * develop has no Order model yet (it comes with task 2.3, and products with
 * F3), so the invoice takes this plain shape. 2.3 maps its order onto it
 * and calls `invoicePaidOrder()` once a payment succeeds.
 */
export interface InvoiceOrderInput {
  /** The order's own reference; one invoice per order. */
  orderRef: string;
  buyer: InvoiceBuyer;
  lines: InvoiceOrderLine[];
  /** Shipping and any fees, GST-inclusive, as charged at checkout. */
  shippingInclusive?: Paise;
  /** If given, the invoice total must equal what the customer paid. */
  amountPaid?: Paise;
}

export interface InvoiceBuyer {
  name: string;
  /** Guest checkout may have no email; the seller's copy is always sent. */
  email?: string;
  phone?: string;
  addressLines: string[];
  pincode: string;
  /** Two-digit GST state code of the delivery address, e.g. "09". */
  stateCode: string;
}

export interface InvoiceOrderLine {
  description: string;
  /** HSN code; falls back to the seller's default HSN when missing. */
  hsn?: string;
  quantity: number;
  /** GST-inclusive price of one unit, in paise. */
  unitPriceInclusive: Paise;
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
  lines: InvoiceLine[];
  totals: InvoiceTotals;
}
