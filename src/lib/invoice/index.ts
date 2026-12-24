import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { invoiceOnConfirm, type ConfirmedOrder, type InvoiceStep } from "./from-order";
import { renderInvoicePdf } from "./pdf";
import { issueAndEmailInvoice, type InvoiceOutcome } from "./service";
import { loadSellerDetails } from "./settings";
import { prismaInvoiceStore } from "./store";
import type { InvoiceOrderInput } from "./types";

export type * from "./types";
export type { InvoiceOutcome } from "./service";
export { renderInvoicePdf };

/**
 * Call once an order is confirmed: paid online (2.3) or placed as cash on
 * delivery (2.7). Issues the GST invoice with the next number for the
 * financial year and emails the PDF to the local mail catcher. Calling it
 * again for the same order is safe.
 */
export async function invoiceConfirmedOrder(order: InvoiceOrderInput): Promise<InvoiceOutcome> {
  const prisma = getPrisma();
  return issueAndEmailInvoice(order, {
    store: prismaInvoiceStore(prisma),
    seller: await loadSellerDetails(prisma, getEnv().INVOICE_SELLER_STATE_CODE),
    mailer: getMailer(),
    renderPdf: renderInvoicePdf,
  });
}

/**
 * For COD (2.7): call when a COD order is confirmed, with
 * `payment: { mode: "cod" }` and `codFeeInclusive`. Never throws; the
 * result says whether the invoice went out.
 */
export function invoiceOrderOnConfirm(order: ConfirmedOrder): Promise<InvoiceStep> {
  return invoiceOnConfirm(order, invoiceConfirmedOrder);
}
