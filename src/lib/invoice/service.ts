import { now as clockNow } from "@/lib/clock";
import type { Mailer } from "@/lib/mail";
import { buildInvoice } from "./compute";
import { buildInvoiceEmail } from "./email";
import { financialYearOf, formatInvoiceNumber } from "./number";
import type { InvoiceRecord, InvoiceStore } from "./store";
import type { InvoiceDocument, InvoiceOrderInput, SellerDetails } from "./types";

export interface InvoiceDeps {
  store: InvoiceStore;
  seller: SellerDetails;
  /** getMailer() in the app: Mailpit only, sample addresses only. */
  mailer: Mailer;
  /** Turns the invoice into PDF bytes (renderInvoicePdf in the app). */
  renderPdf: (doc: InvoiceDocument) => Promise<Uint8Array>;
  now?: () => Date;
}

export interface InvoiceOutcome {
  invoice: InvoiceRecord;
  /** A new number was used for this call. */
  created: boolean;
  /** The email went out during this call. */
  emailed: boolean;
}

/**
 * Issues the order's invoice and emails the PDF. Safe to call again for
 * the same order (a retried payment webhook, say): it reuses the invoice
 * and its number, and only emails if the earlier email never went out.
 */
export async function issueAndEmailInvoice(
  order: InvoiceOrderInput,
  deps: InvoiceDeps,
): Promise<InvoiceOutcome> {
  // The app clock (APP_NOW under test hooks), so tests can check that
  // numbers restart on 1 April.
  const now = deps.now ?? clockNow;
  const issuedAt = now();
  const fy = financialYearOf(issuedAt);

  const { record, created } = await deps.store.issue(order.orderRef, fy.label, (sequence) =>
    buildInvoice(order, deps.seller, {
      number: formatInvoiceNumber(deps.seller.invoicePrefix, fy.short, sequence),
      financialYear: fy.label,
      sequence,
      issuedAt,
    }),
  );

  if (record.emailedAt) {
    return { invoice: record, created, emailed: false };
  }
  const pdf = await deps.renderPdf(record.document);
  await deps.mailer.send(buildInvoiceEmail(record.document, pdf));
  const invoice = await deps.store.markEmailed(record.id, now());
  return { invoice, created, emailed: true };
}
