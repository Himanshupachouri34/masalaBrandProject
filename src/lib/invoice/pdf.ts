import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Paise } from "@/lib/money/gst";
import { formatRs } from "./format";
import type { InvoiceDocument, InvoiceLine } from "./types";

/**
 * Renders the invoice as an A4 PDF with pdf-lib's built-in Helvetica.
 *
 * Helvetica only covers Latin characters, so amounts print as "Rs." rather
 * than the rupee sign, and any other character (Devanagari, for example)
 * prints as "?". A Unicode font is needed before invoices show Hindi.
 */

const PAGE: [number, number] = [595.28, 841.89]; // A4 in points
const MARGIN = 40;
const BODY = 9;
const SMALL = 8;
const LINE = 12;
const INK = rgb(0.1, 0.1, 0.1);
const MUTED = rgb(0.4, 0.4, 0.4);
const RED = rgb(0.75, 0.1, 0.1);

export const SAMPLE_BANNER = "SAMPLE INVOICE: test order, not a real tax invoice";

/** Keeps only characters Helvetica (WinAnsi) can draw. */
export function toPdfText(value: string): string {
  return value
    .replace(/₹/g, "Rs.")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

interface Column {
  title: string;
  width: number;
  align: "left" | "right";
  value: (line: InvoiceLine) => string;
}

function columns(intraState: boolean): Column[] {
  const money = (pick: (l: InvoiceLine) => Paise) => (l: InvoiceLine) => formatRs(pick(l)).slice(4);
  const tax: Column[] = intraState
    ? [
        { title: "CGST", width: 45, align: "right", value: money((l) => l.cgst) },
        { title: "SGST", width: 45, align: "right", value: money((l) => l.sgst) },
      ]
    : [{ title: "IGST", width: 90, align: "right", value: money((l) => l.igst) }];
  return [
    { title: "#", width: 16, align: "left", value: (l) => String(l.index) },
    { title: "Description", width: 130, align: "left", value: (l) => l.description },
    { title: "HSN", width: 55, align: "left", value: (l) => l.hsn },
    { title: "Qty", width: 28, align: "right", value: (l) => String(l.quantity) },
    { title: "Rate (incl.)", width: 50, align: "right", value: money((l) => l.unitPriceInclusive) },
    { title: "Taxable", width: 55, align: "right", value: money((l) => l.taxable) },
    { title: "GST %", width: 35, align: "right", value: (l) => `${l.gstRate}%` },
    ...tax,
    { title: "Total", width: 56, align: "right", value: money((l) => l.total) },
  ];
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = toPdfText(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

class Writer {
  page!: PDFPage;
  y = 0;

  constructor(
    private pdf: PDFDocument,
    private regular: PDFFont,
    private bold: PDFFont,
    private sample: boolean,
  ) {}

  newPage(): void {
    this.page = this.pdf.addPage(PAGE);
    this.y = PAGE[1] - MARGIN;
    if (this.sample) {
      this.page.drawText("SAMPLE", {
        x: 120,
        y: 260,
        size: 120,
        font: this.bold,
        color: RED,
        opacity: 0.08,
        rotate: degrees(45),
      });
      const width = PAGE[0] - 2 * MARGIN;
      this.page.drawRectangle({ x: MARGIN, y: this.y - 18, width, height: 20, color: RED });
      this.text(SAMPLE_BANNER, MARGIN + 6, this.y - 12, { bold: true, color: rgb(1, 1, 1) });
      this.y -= 32;
    }
  }

  text(
    value: string,
    x: number,
    y: number,
    opts: { bold?: boolean; size?: number; color?: ReturnType<typeof rgb>; align?: "left" | "right" } = {},
  ): void {
    const font = opts.bold ? this.bold : this.regular;
    const size = opts.size ?? BODY;
    const safe = toPdfText(value);
    const left = opts.align === "right" ? x - font.widthOfTextAtSize(safe, size) : x;
    this.page.drawText(safe, { x: left, y, size, font, color: opts.color ?? INK });
  }

  line(y: number): void {
    this.page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE[0] - MARGIN, y },
      thickness: 0.5,
      color: MUTED,
    });
  }

  ensure(height: number, onNewPage: () => void): void {
    if (this.y - height < MARGIN + 60) {
      this.newPage();
      onNewPage();
    }
  }

  get regularFont(): PDFFont {
    return this.regular;
  }
}

export async function renderInvoicePdf(doc: InvoiceDocument): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const issued = new Date(doc.issuedAt);
  pdf.setTitle(`${doc.sample ? "SAMPLE " : ""}Tax invoice ${doc.number}`);
  pdf.setSubject(doc.sample ? SAMPLE_BANNER : `Tax invoice for order ${doc.orderRef}`);
  pdf.setAuthor(toPdfText(doc.seller.legalName));
  pdf.setKeywords([doc.number, doc.orderRef, ...(doc.sample ? ["SAMPLE"] : [])]);
  pdf.setCreator("masala-brand");
  pdf.setProducer("masala-brand");
  pdf.setCreationDate(issued);
  pdf.setModificationDate(issued);

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const w = new Writer(pdf, regular, bold, doc.sample);
  const right = PAGE[0] - MARGIN;

  w.newPage();

  // Title and invoice details.
  w.text("TAX INVOICE", MARGIN, w.y - 14, { bold: true, size: 16 });
  const details: Array<[string, string]> = [
    ["Invoice no.", doc.number],
    ["Invoice date", formatDate(doc.issuedAt)],
    ["Order", doc.orderRef],
    ["Place of supply", `${doc.placeOfSupply.name} (${doc.placeOfSupply.code})`],
    ["Payment", doc.payment.label],
  ];
  let dy = w.y - 4;
  for (const [label, value] of details) {
    w.text(label, right - 150, dy, { size: SMALL, color: MUTED });
    w.text(value, right, dy, { bold: true, size: SMALL, align: "right" });
    dy -= LINE;
  }

  // Seller.
  let sy = w.y - 34;
  w.text(doc.seller.legalName, MARGIN, sy, { bold: true });
  sy -= LINE;
  for (const addressLine of doc.seller.addressLines) {
    w.text(addressLine, MARGIN, sy, { size: SMALL });
    sy -= LINE - 2;
  }
  w.text(`GSTIN: ${doc.seller.gstin}`, MARGIN, sy, { size: SMALL });
  sy -= LINE - 2;
  w.text(`FSSAI Lic. No.: ${doc.seller.fssai}`, MARGIN, sy, { size: SMALL });
  w.y = Math.min(sy, dy) - 16;

  // Buyer.
  w.text("Bill to / Ship to", MARGIN, w.y, { size: SMALL, color: MUTED });
  w.y -= LINE;
  w.text(doc.buyer.name, MARGIN, w.y, { bold: true });
  w.y -= LINE;
  const buyerLines = [
    ...doc.buyer.addressLines,
    `${doc.placeOfSupply.name} ${doc.buyer.pincode}`,
    ...(doc.buyer.phone ? [`Phone: ${doc.buyer.phone}`] : []),
  ];
  for (const buyerLine of buyerLines) {
    w.text(buyerLine, MARGIN, w.y, { size: SMALL });
    w.y -= LINE - 2;
  }
  w.y -= 12;

  // Line items.
  const cols = columns(doc.intraState);
  const header = () => {
    w.line(w.y + 4);
    let x = MARGIN;
    for (const col of cols) {
      const at = col.align === "right" ? x + col.width - 2 : x;
      w.text(col.title, at, w.y - 8, { bold: true, size: SMALL, align: col.align });
      x += col.width;
    }
    w.y -= 14;
    w.line(w.y + 2);
    w.y -= 4;
  };
  header();
  for (const item of doc.lines) {
    const descCol = cols[1];
    const descLines = wrap(item.description, w.regularFont, SMALL, descCol.width - 4);
    const height = descLines.length * (LINE - 2) + 4;
    w.ensure(height, header);
    let x = MARGIN;
    for (const col of cols) {
      if (col === descCol) {
        descLines.forEach((dl, i) =>
          w.text(dl, x, w.y - 8 - i * (LINE - 2), { size: SMALL }),
        );
      } else {
        const at = col.align === "right" ? x + col.width - 2 : x;
        w.text(col.value(item), at, w.y - 8, { size: SMALL, align: col.align });
      }
      x += col.width;
    }
    w.y -= height;
  }
  w.line(w.y + 2);
  w.y -= 8;

  // Totals.
  const t = doc.totals;
  const totalRows: Array<[string, Paise, boolean]> = [
    ["Taxable value", t.taxable, false],
    ...(doc.intraState
      ? ([
          ["CGST", t.cgst, false],
          ["SGST", t.sgst, false],
        ] as Array<[string, Paise, boolean]>)
      : ([["IGST", t.igst, false]] as Array<[string, Paise, boolean]>)),
    ["Total GST", t.gst, false],
    [doc.payment.mode === "cod" ? "To collect on delivery (incl. GST)" : "Invoice total (incl. GST)", t.total, true],
  ];
  w.ensure(totalRows.length * LINE + 40, () => undefined);
  for (const [label, amount, strong] of totalRows) {
    w.text(label, right - 200, w.y - 8, { size: SMALL, bold: strong });
    w.text(formatRs(amount), right, w.y - 8, { size: strong ? BODY : SMALL, bold: strong, align: "right" });
    w.y -= LINE;
  }

  w.y -= 16;
  w.text("Prices include GST. Tax is not payable on reverse charge.", MARGIN, w.y, {
    size: SMALL,
    color: MUTED,
  });
  w.y -= LINE - 2;
  w.text("This is a computer-generated invoice and needs no signature.", MARGIN, w.y, {
    size: SMALL,
    color: MUTED,
  });

  return pdf.save({ useObjectStreams: false });
}
