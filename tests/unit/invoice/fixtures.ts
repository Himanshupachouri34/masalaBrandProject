import type { InvoiceDocument, InvoiceOrderInput, SellerDetails } from "@/lib/invoice/types";
import type { InvoiceRecord, InvoiceStore } from "@/lib/invoice/store";
import { parseSellerDetails } from "@/lib/invoice/settings";

/** The same values prisma/seed.ts loads. */
export const SAMPLE_SETTINGS: Record<string, string> = {
  invoiceSellerLegalName: "SAMPLE-Masala Co. Private Limited",
  invoiceSellerAddress: "SAMPLE-1 Sample Road\nSAMPLE-Industrial Area, Hathras\nUttar Pradesh 204101",
  invoiceSellerStateCode: "09",
  invoiceSellerGstin: "SAMPLE-09AAAAA0000A1Z5",
  invoiceSellerFssai: "SAMPLE-10000000000000",
  invoiceNumberPrefix: "SAMPLE",
  invoiceDefaultHsn: "SAMPLE-0910",
  invoiceCopyEmail: "SAMPLE-invoices@sample.invalid",
  invoiceChargesGstRate: "5",
};

export const seller: SellerDetails = parseSellerDetails(SAMPLE_SETTINGS);

export function sampleOrder(overrides: Partial<InvoiceOrderInput> = {}): InvoiceOrderInput {
  return {
    orderRef: "SAMPLE-ORDER-1",
    buyer: {
      name: "SAMPLE-Asha Verma",
      email: "SAMPLE-asha@sample.invalid",
      phone: "SAMPLE-9000000001",
      addressLines: ["SAMPLE-12 Test Lane"],
      pincode: "204101",
      stateCode: "09",
    },
    lines: [
      {
        description: "SAMPLE-Garam Masala 100 g",
        hsn: "SAMPLE-0910",
        quantity: 2,
        unitPriceInclusive: 14900,
        gstRate: 5,
      },
      {
        description: "SAMPLE-Haldi (Turmeric) Powder 200 g",
        quantity: 1,
        unitPriceInclusive: 9900,
        gstRate: 5,
      },
    ],
    payment: { mode: "prepaid", method: "UPI" },
    shippingInclusive: 4900,
    ...overrides,
  };
}

/**
 * In-memory InvoiceStore with the same promises as the Postgres one:
 * issuing is serialised, and nothing is kept if building the invoice fails.
 */
export function memoryInvoiceStore(): InvoiceStore & { records: InvoiceRecord[] } {
  const records: InvoiceRecord[] = [];
  const counters = new Map<string, number>();
  let queue: Promise<unknown> = Promise.resolve();
  let nextId = 1;

  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const run = queue.then(work, work);
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    records,
    async findByOrderRef(orderRef) {
      return records.find((r) => r.orderRef === orderRef) ?? null;
    },
    issue(orderRef, financialYear, build) {
      return serial(async () => {
        await Promise.resolve(); // let other callers interleave, as a database would
        const existing = records.find((r) => r.orderRef === orderRef);
        if (existing) return { record: existing, created: false };
        const sequence = (counters.get(financialYear) ?? 0) + 1;
        const document: InvoiceDocument = build(sequence); // throws → nothing saved
        counters.set(financialYear, sequence);
        const record: InvoiceRecord = {
          id: `inv_${nextId++}`,
          number: document.number,
          orderRef,
          financialYear,
          sequence,
          issuedAt: new Date(document.issuedAt),
          document,
          emailedAt: null,
        };
        records.push(record);
        return { record, created: true };
      });
    },
    async markEmailed(id, at) {
      const record = records.find((r) => r.id === id);
      if (!record) throw new Error(`No invoice ${id}`);
      record.emailedAt = at;
      return record;
    },
  };
}
