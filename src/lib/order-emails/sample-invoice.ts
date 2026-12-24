import type { InvoiceSource } from "./types";

/**
 * Placeholder invoice until task 2.5 (GST invoice PDF) merges: a plain text
 * file, clearly marked SAMPLE, so the attachment can be seen in Mailpit.
 * Swap it for 2.5's invoice source in getOrderEmailDeps().
 */
export const sampleInvoiceSource: InvoiceSource = {
  async forOrder(order) {
    return {
      filename: `SAMPLE-invoice-${order.reference}.txt`,
      contentType: "text/plain; charset=utf-8",
      content: [
        "SAMPLE INVOICE PLACEHOLDER - NOT A REAL INVOICE",
        "",
        `Order: ${order.reference}`,
        "The GST invoice (task 2.5) will replace this file.",
      ].join("\n"),
    };
  },
};
