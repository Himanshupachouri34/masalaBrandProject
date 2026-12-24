import { inflateSync } from "node:zlib";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildInvoice } from "@/lib/invoice/compute";
import { SAMPLE_BANNER, renderInvoicePdf, toPdfText } from "@/lib/invoice/pdf";
import { sampleOrder, seller } from "./fixtures";

const identity = {
  number: "SAMPLE/2627/0001",
  financialYear: "2026-27",
  sequence: 1,
  issuedAt: new Date("2026-12-24T09:00:00Z"),
};

/** Every page's drawing commands, unzipped, so the test can look for text. */
function pageText(bytes: Uint8Array): string {
  const buf = Buffer.from(bytes);
  const raw = buf.toString("latin1");
  const out: string[] = [];
  const re = /stream\r?\n/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    if (raw.slice(match.index - 3, match.index) === "end") continue;
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start);
    if (end === -1) break;
    const chunk = buf.subarray(start, end);
    try {
      out.push(inflateSync(chunk).toString("latin1"));
    } catch {
      out.push(chunk.toString("latin1"));
    }
    re.lastIndex = end;
  }
  return out.join("\n");
}

/** pdf-lib writes Helvetica text as hex strings. */
const hex = (s: string) => `<${Buffer.from(s, "latin1").toString("hex").toUpperCase()}>`;

describe("renderInvoicePdf", () => {
  it("makes a one-page A4 PDF marked SAMPLE", async () => {
    const bytes = await renderInvoicePdf(buildInvoice(sampleOrder(), seller, identity));
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toBe("SAMPLE Tax invoice SAMPLE/2627/0001");
    expect(pdf.getSubject()).toBe(SAMPLE_BANNER);
    expect(pdf.getKeywords()).toContain("SAMPLE");
    const [width, height] = [pdf.getPage(0).getWidth(), pdf.getPage(0).getHeight()];
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);
  });

  it("prints the seller identifiers, HSN codes and totals", async () => {
    const raw = pageText(await renderInvoicePdf(buildInvoice(sampleOrder(), seller, identity)));
    for (const text of [
      "TAX INVOICE",
      "SAMPLE/2627/0001",
      "GSTIN: SAMPLE-09AAAAA0000A1Z5",
      "FSSAI Lic. No.: SAMPLE-10000000000000",
      "SAMPLE-0910",
      "CGST",
      "SGST",
      "Rs. 446.00",
      "Uttar Pradesh (09)",
      "Paid online (UPI)",
    ]) {
      expect(raw, text).toContain(hex(text));
    }
  });

  it("prints the COD fee line and the amount to collect", async () => {
    const order = sampleOrder({ payment: { mode: "cod" }, codFeeInclusive: 3900 });
    const raw = pageText(await renderInvoicePdf(buildInvoice(order, seller, identity)));
    for (const text of ["Cash on delivery", "Cash on delivery fee", "To collect on delivery (incl. GST)"]) {
      expect(raw, text).toContain(hex(text));
    }
  });

  it("uses an IGST column for another state", async () => {
    const order = sampleOrder();
    order.buyer = { ...order.buyer, stateCode: "27" };
    const raw = pageText(await renderInvoicePdf(buildInvoice(order, seller, identity)));
    expect(raw).toContain(hex("IGST"));
    expect(raw).not.toContain(hex("CGST"));
  });

  it("runs onto more pages for long orders", async () => {
    const order = sampleOrder({
      lines: Array.from({ length: 80 }, (_, i) => ({
        description: `SAMPLE-Masala ${i + 1} with a long name that wraps onto a second line`,
        quantity: 1,
        unitPriceInclusive: 9900,
        gstRate: 5 as const,
      })),
    });
    const pdf = await PDFDocument.load(await renderInvoicePdf(buildInvoice(order, seller, identity)));
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });

  it("does not crash on Hindi text", async () => {
    const order = sampleOrder();
    order.buyer = { ...order.buyer, name: "आशा वर्मा" };
    await expect(renderInvoicePdf(buildInvoice(order, seller, identity))).resolves.toBeInstanceOf(
      Uint8Array,
    );
  });
});

describe("toPdfText", () => {
  it("swaps the rupee sign and characters Helvetica cannot draw", () => {
    expect(toPdfText("₹149")).toBe("Rs.149");
    expect(toPdfText("हल्दी")).toBe("?????");
    expect(toPdfText("Line one\nline two")).toBe("Line one line two");
  });
});
