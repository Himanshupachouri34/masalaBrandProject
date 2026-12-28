import { describe, expect, it, vi } from "vitest";
import { buildInvoice } from "@/lib/invoice/compute";
import { invoiceDownloadForOrder, pdfResponse } from "@/lib/invoice/download";
import { sampleOrder, seller } from "./fixtures";

const doc = buildInvoice(sampleOrder({ orderRef: "ORD-000001" }), seller, {
  number: "SAMPLE/2627/0001",
  financialYear: "2026-27",
  sequence: 1,
  issuedAt: new Date("2026-12-24T09:00:00Z"),
});

function deps(overrides: Partial<Parameters<typeof invoiceDownloadForOrder>[1]> = {}) {
  return {
    findOrderReference: vi.fn(async (id: string) => (id === "order_1" ? "ORD-000001" : null)),
    findInvoiceDocument: vi.fn(async (ref: string) => (ref === "ORD-000001" ? doc : null)),
    renderPdf: vi.fn(async () => new TextEncoder().encode("%PDF-1.7 fake")),
    ...overrides,
  };
}

describe("invoiceDownloadForOrder", () => {
  it("rebuilds the PDF from the saved invoice", async () => {
    const d = deps();
    const download = await invoiceDownloadForOrder("order_1", d);
    expect(download?.filename).toBe("invoice-SAMPLE-2627-0001.pdf");
    expect(d.renderPdf).toHaveBeenCalledWith(doc);
  });

  it("finds nothing for an unknown order or one with no invoice yet", async () => {
    expect(await invoiceDownloadForOrder("missing", deps())).toBeNull();
    expect(
      await invoiceDownloadForOrder("order_1", deps({ findInvoiceDocument: vi.fn(async () => null) })),
    ).toBeNull();
  });
});

describe("pdfResponse", () => {
  it("sends the PDF as a download", async () => {
    const response = pdfResponse({ filename: "invoice-SAMPLE-2627-0001.pdf", bytes: new Uint8Array([37, 80]) });
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="invoice-SAMPLE-2627-0001.pdf"',
    );
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([37, 80]));
  });
});
