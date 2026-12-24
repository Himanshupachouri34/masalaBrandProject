import type { MailMessage } from "@/lib/mail";
import { formatRs } from "./format";
import type { InvoiceDocument } from "./types";

export function invoiceFileName(doc: InvoiceDocument): string {
  return `invoice-${doc.number.replace(/\//g, "-")}.pdf`;
}

export function invoiceSubject(doc: InvoiceDocument): string {
  return `${doc.sample ? "[SAMPLE] " : ""}Tax invoice ${doc.number} for order ${doc.orderRef}`;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The invoice email, with the PDF attached. It goes to the buyer when the
 * order has an email address, with a hidden copy to the seller, so every
 * order leaves an invoice in the inbox, even for phone-only guests.
 */
export function buildInvoiceEmail(doc: InvoiceDocument, pdf: Uint8Array): MailMessage {
  const copy = doc.seller.copyEmail;
  const buyerEmail = doc.buyer.email?.trim();
  const paragraphs = [
    ...(doc.sample
      ? ["SAMPLE: this is a test order from the dummy build. It is not a real tax invoice."]
      : []),
    `Hello ${doc.buyer.name},`,
    `Thank you for your order ${doc.orderRef}. Your tax invoice ${doc.number} is attached.`,
    `Invoice total: ${formatRs(doc.totals.total)} (includes GST of ${formatRs(doc.totals.gst)}).`,
    doc.payment.mode === "cod"
      ? `Payment: cash on delivery. Please keep ${formatRs(doc.totals.total)} ready for the courier.`
      : `Payment: ${doc.payment.label}.`,
    `${doc.seller.legalName}\nGSTIN: ${doc.seller.gstin}`,
  ];

  return {
    to: buyerEmail || copy,
    ...(buyerEmail && buyerEmail !== copy ? { bcc: copy } : {}),
    subject: invoiceSubject(doc),
    text: paragraphs.join("\n\n"),
    html: paragraphs
      .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
      .join("\n"),
    attachments: [
      {
        filename: invoiceFileName(doc),
        content: Buffer.from(pdf),
        contentType: "application/pdf",
      },
    ],
  };
}
