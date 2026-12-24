import { GST_RATES, splitInclusivePrice, type GstRate, type Paise } from "@/lib/money/gst";
import { gstStateName } from "./states";
import type {
  InvoiceDocument,
  InvoiceLine,
  InvoiceOrderInput,
  InvoiceTotals,
  SellerDetails,
} from "./types";

export const SHIPPING_DESCRIPTION = "Shipping and handling";
export const COD_FEE_DESCRIPTION = "Cash on delivery fee";

export function paymentLabel(payment: InvoiceOrderInput["payment"]): string {
  if (payment.mode === "cod") return "Cash on delivery";
  return payment.method ? `Paid online (${payment.method})` : "Paid online";
}

export interface InvoiceIdentity {
  number: string;
  financialYear: string;
  sequence: number;
  issuedAt: Date;
}

/** Seller identifiers still hold SAMPLE- placeholders: mark the invoice. */
export function isSampleSeller(seller: SellerDetails): boolean {
  return [seller.gstin, seller.fssai, seller.legalName].some((v) => v.startsWith("SAMPLE-"));
}

function lineFromAmount(
  index: number,
  description: string,
  hsn: string,
  quantity: number,
  unitPriceInclusive: Paise,
  gstRate: GstRate,
  intraState: boolean,
): InvoiceLine {
  const split = splitInclusivePrice(unitPriceInclusive * quantity, gstRate);
  return {
    index,
    description,
    hsn,
    quantity,
    unitPriceInclusive,
    gstRate,
    taxable: split.taxable,
    cgst: intraState ? split.cgst : 0,
    sgst: intraState ? split.sgst : 0,
    igst: intraState ? 0 : split.gst,
    total: split.total,
  };
}

function sumTotals(lines: InvoiceLine[]): InvoiceTotals {
  const totals = { taxable: 0, cgst: 0, sgst: 0, igst: 0, gst: 0, total: 0 };
  for (const line of lines) {
    totals.taxable += line.taxable;
    totals.cgst += line.cgst;
    totals.sgst += line.sgst;
    totals.igst += line.igst;
    totals.total += line.total;
  }
  totals.gst = totals.cgst + totals.sgst + totals.igst;
  return totals;
}

/**
 * Works out every figure on the invoice from a paid order. Pure: no
 * database, no clock. Throws on anything that would print a wrong invoice.
 */
export function buildInvoice(
  order: InvoiceOrderInput,
  seller: SellerDetails,
  identity: InvoiceIdentity,
): InvoiceDocument {
  if (!order.orderRef.trim()) {
    throw new RangeError("Order reference is required");
  }
  if (order.lines.length === 0) {
    throw new RangeError(`Order ${order.orderRef} has no lines to invoice`);
  }
  const placeOfSupply = { code: order.buyer.stateCode, name: gstStateName(order.buyer.stateCode) };
  const intraState = order.buyer.stateCode === seller.stateCode;

  const lines = order.lines.map((line, i) => {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      throw new RangeError(`Line ${i + 1}: quantity must be a whole number from 1`);
    }
    if (!(GST_RATES as readonly number[]).includes(line.gstRate)) {
      throw new RangeError(`Line ${i + 1}: ${line.gstRate}% is not a GST rate`);
    }
    return lineFromAmount(
      i + 1,
      line.description,
      line.hsn?.trim() || seller.defaultHsn,
      line.quantity,
      line.unitPriceInclusive,
      line.gstRate,
      intraState,
    );
  });

  const codFee = order.codFeeInclusive ?? 0;
  if (codFee > 0 && order.payment.mode !== "cod") {
    throw new RangeError(`Order ${order.orderRef} has a COD fee but is not a COD order`);
  }

  // Shipping and the COD fee are taxed at the one rate set for charges
  // (seller.chargesGstRate, SAMPLE 5%), and take the HSN of the main item:
  // the line with the highest value.
  const main = lines.reduce((a, b) => (b.total > a.total ? b : a));
  const charges: Array<[string, number]> = [
    [SHIPPING_DESCRIPTION, order.shippingInclusive ?? 0],
    [COD_FEE_DESCRIPTION, codFee],
  ];
  for (const [description, amount] of charges) {
    if (amount > 0) {
      lines.push(
        lineFromAmount(
          lines.length + 1,
          description,
          main.hsn,
          1,
          amount,
          seller.chargesGstRate,
          intraState,
        ),
      );
    }
  }

  const totals = sumTotals(lines);
  if (order.amountPaid !== undefined && order.amountPaid !== totals.total) {
    throw new RangeError(
      `Invoice total ${totals.total} paise does not match the ${order.amountPaid} paise charged for order ${order.orderRef}`,
    );
  }

  return {
    number: identity.number,
    financialYear: identity.financialYear,
    sequence: identity.sequence,
    issuedAt: identity.issuedAt.toISOString(),
    orderRef: order.orderRef,
    sample: isSampleSeller(seller),
    seller,
    buyer: order.buyer,
    placeOfSupply,
    intraState,
    payment: { mode: order.payment.mode, label: paymentLabel(order.payment) },
    lines,
    totals,
  };
}
