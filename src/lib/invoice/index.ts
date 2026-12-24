import { getPrisma } from "@/lib/db/prisma";
import { getMailer } from "@/lib/mail";
import { renderInvoicePdf } from "./pdf";
import { issueAndEmailInvoice, type InvoiceOutcome } from "./service";
import { loadSellerDetails } from "./settings";
import { prismaInvoiceStore } from "./store";
import type { InvoiceOrderInput } from "./types";

export type * from "./types";
export type { InvoiceOutcome } from "./service";
export { renderInvoicePdf };

/**
 * Call once an order's payment succeeds (task 2.3). Issues the GST invoice
 * with the next number for the financial year and emails the PDF to the
 * local mail catcher. Calling it again for the same order is safe.
 */
export async function invoicePaidOrder(order: InvoiceOrderInput): Promise<InvoiceOutcome> {
  const prisma = getPrisma();
  return issueAndEmailInvoice(order, {
    store: prismaInvoiceStore(prisma),
    seller: await loadSellerDetails(prisma),
    mailer: getMailer(),
    renderPdf: renderInvoicePdf,
  });
}
