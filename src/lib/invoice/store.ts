import type { PrismaClient } from "@/generated/prisma/client";
import type { InvoiceDocument } from "./types";

export interface InvoiceRecord {
  id: string;
  number: string;
  orderRef: string;
  financialYear: string;
  sequence: number;
  issuedAt: Date;
  document: InvoiceDocument;
  emailedAt: Date | null;
}

export interface IssueResult {
  record: InvoiceRecord;
  /** False when the order already had an invoice (no new number used). */
  created: boolean;
}

/**
 * Where invoices and the per-year counter live. `issue` must be atomic:
 * the next number is taken and the invoice saved together, so numbers
 * never repeat or skip, even if building the invoice fails.
 */
export interface InvoiceStore {
  findByOrderRef(orderRef: string): Promise<InvoiceRecord | null>;
  issue(
    orderRef: string,
    financialYear: string,
    build: (sequence: number) => InvoiceDocument,
  ): Promise<IssueResult>;
  markEmailed(id: string, at: Date): Promise<InvoiceRecord>;
}

interface InvoiceRow {
  id: string;
  number: string;
  orderRef: string;
  financialYear: string;
  sequence: number;
  issuedAt: Date;
  document: unknown;
  emailedAt: Date | null;
}

function toRecord(row: InvoiceRow): InvoiceRecord {
  return {
    id: row.id,
    number: row.number,
    orderRef: row.orderRef,
    financialYear: row.financialYear,
    sequence: row.sequence,
    issuedAt: row.issuedAt,
    document: row.document as InvoiceDocument,
    emailedAt: row.emailedAt,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

/** Postgres-backed store. The counter row is locked for the transaction. */
export function prismaInvoiceStore(prisma: PrismaClient): InvoiceStore {
  const findByOrderRef = async (orderRef: string) => {
    const row = await prisma.invoice.findUnique({ where: { orderRef } });
    return row ? toRecord(row) : null;
  };

  const issueOnce = (orderRef: string, financialYear: string, build: (n: number) => InvoiceDocument) =>
    prisma.$transaction(async (tx) => {
      const existing = await tx.invoice.findUnique({ where: { orderRef } });
      if (existing) return { record: toRecord(existing), created: false };

      const counter = await tx.invoiceCounter.upsert({
        where: { financialYear },
        create: { financialYear, lastNumber: 1 },
        update: { lastNumber: { increment: 1 } },
      });
      const document = build(counter.lastNumber);
      const row = await tx.invoice.create({
        data: {
          number: document.number,
          orderRef,
          financialYear,
          sequence: counter.lastNumber,
          issuedAt: new Date(document.issuedAt),
          buyerEmail: document.buyer.email ?? null,
          taxablePaise: document.totals.taxable,
          gstPaise: document.totals.gst,
          totalPaise: document.totals.total,
          document: document as object,
        },
      });
      return { record: toRecord(row), created: true };
    });

  return {
    findByOrderRef,
    async issue(orderRef, financialYear, build) {
      try {
        return await issueOnce(orderRef, financialYear, build);
      } catch (error) {
        // Two requests raced: either for the same order (the other one won,
        // so return its invoice) or to create the year's first counter row
        // (try once more, now that the row exists).
        if (!isUniqueViolation(error)) throw error;
        const existing = await findByOrderRef(orderRef);
        if (existing) return { record: existing, created: false };
        return issueOnce(orderRef, financialYear, build);
      }
    },
    async markEmailed(id, at) {
      return toRecord(await prisma.invoice.update({ where: { id }, data: { emailedAt: at } }));
    },
  };
}
