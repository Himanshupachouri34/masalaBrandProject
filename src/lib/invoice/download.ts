import { invoiceFileName } from "./email";
import type { InvoiceDocument } from "./types";

export interface InvoiceDownload {
  filename: string;
  bytes: Uint8Array;
}

export interface InvoiceDownloadDeps {
  /** The order's reference (ORD-000001) from its id, or null if no such order. */
  findOrderReference(orderId: string): Promise<string | null>;
  /** The stored invoice snapshot for an order reference, or null if none yet. */
  findInvoiceDocument(orderRef: string): Promise<InvoiceDocument | null>;
  renderPdf(doc: InvoiceDocument): Promise<Uint8Array>;
}

/**
 * The PDF for an order's invoice, rebuilt from the snapshot saved when it
 * was issued, so the download matches the emailed copy. Null when the order
 * doesn't exist or has no invoice yet.
 */
export async function invoiceDownloadForOrder(
  orderId: string,
  deps: InvoiceDownloadDeps,
): Promise<InvoiceDownload | null> {
  const reference = await deps.findOrderReference(orderId);
  if (!reference) return null;
  const doc = await deps.findInvoiceDocument(reference);
  if (!doc) return null;
  return { filename: invoiceFileName(doc), bytes: await deps.renderPdf(doc) };
}

export function pdfResponse(download: InvoiceDownload): Response {
  return new Response(Buffer.from(download.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${download.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
