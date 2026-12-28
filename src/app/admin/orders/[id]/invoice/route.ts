import { connection } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { renderInvoicePdf } from "@/lib/invoice";
import { invoiceDownloadForOrder, pdfResponse } from "@/lib/invoice/download";
import type { InvoiceDocument } from "@/lib/invoice/types";
import { orderReference } from "@/lib/payments/status";

// GET /admin/orders/:id/invoice: downloads the order's GST invoice PDF
// (task 2.5). Admin has no sign-in yet; admin sign-in (7.4) must guard this
// before any real customer data is stored.
export async function GET(_request: Request, { params }: RouteContext<"/admin/orders/[id]/invoice">) {
  await connection();
  const { id } = await params;
  const prisma = getPrisma();
  const download = await invoiceDownloadForOrder(id, {
    async findOrderReference(orderId) {
      const order = await prisma.order.findUnique({ where: { id: orderId }, select: { number: true } });
      return order ? orderReference(order.number) : null;
    },
    async findInvoiceDocument(orderRef) {
      const invoice = await prisma.invoice.findUnique({ where: { orderRef }, select: { document: true } });
      return invoice ? (invoice.document as unknown as InvoiceDocument) : null;
    },
    renderPdf: renderInvoicePdf,
  });
  if (!download) {
    return new Response("No invoice for this order yet.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return pdfResponse(download);
}
