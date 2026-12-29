/**
 * THE single seed file for the dummy build.
 *
 * Rules (from the Tech Lead's plan):
 * - Every placeholder value lives in this file, nowhere else.
 * - Every sample value starts with "SAMPLE-" so a search for SAMPLE finds it.
 * - No real prices, supplier names or lab reports: the repo is public.
 *
 * Run with: npm run db:seed (safe to run again; it upserts).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const SAMPLE_SETTINGS: Record<string, string> = {
  brandName: "SAMPLE-Masala Co.",
  supportEmail: "SAMPLE-support@sample.invalid",
  whatsappNumber: "SAMPLE-919000000000",

  // Cart (task 2.1). Amounts in paise, GST included: ₹499 free-shipping
  // threshold and a ₹49 shipping fee below it. Edit them at /admin/shipping.
  freeShippingThresholdPaise: "SAMPLE-49900",
  shippingFeePaise: "SAMPLE-4900",

  // Default amount for "Create a test order" in /admin/orders (₹149.00).
  "SAMPLE-testOrderAmountPaise": "14900",

  // Task 4.2: shown in every footer and on the contact page, next to
  // supportEmail and whatsappNumber above. Key names and values match F4.
  // Phone numbers are +91 00000 00000: no Indian number starts with 0, so
  // they can't reach a real person.
  legalName: "SAMPLE-Masala Co. Private Limited",
  registeredAddress: "SAMPLE-1 Sample Street, Hathras, Uttar Pradesh 204101",
  dispatchAddress: "SAMPLE-2 Sample Godown Road, Hathras, Uttar Pradesh 204101",
  fssaiLicence: "SAMPLE-FSSAI-000",
  supportPhone: "SAMPLE-+91 00000 00000",
  supportHours: "SAMPLE-Mon to Sat, 10 am to 6 pm",
  // The grievance officer is also the contact named in the checkout privacy
  // notice (task 4.3).
  grievanceOfficerName: "SAMPLE-Sample Officer",
  grievanceOfficerDesignation: "SAMPLE-Grievance Officer",
  grievanceOfficerEmail: "SAMPLE-grievance@sample.invalid",
  grievanceOfficerPhone: "SAMPLE-+91 00000 00000",

  // Task 2.5: seller details printed on every GST invoice. While these are
  // SAMPLE- values the invoice and its email are marked SAMPLE.
  invoiceSellerLegalName: "SAMPLE-Masala Co. Private Limited",
  invoiceSellerAddress: "SAMPLE-1 Sample Road\nSAMPLE-Industrial Area, Hathras\nUttar Pradesh 204101",
  // Not a placeholder: GST state code of Uttar Pradesh, where the brand is.
  // It decides CGST + SGST (same state) or IGST (other states).
  invoiceSellerStateCode: "09",
  invoiceSellerGstin: "SAMPLE-09AAAAA0000A1Z5",
  invoiceSellerFssai: "SAMPLE-10000000000000",
  // Invoice numbers look like SAMPLE/2627/0001 (16 characters at most).
  invoiceNumberPrefix: "SAMPLE",
  // Used when a line has no HSN of its own (products and their HSN codes
  // arrive with F3).
  invoiceDefaultHsn: "SAMPLE-0910",
  // GST rate (percent) on shipping and the COD fee, set in one place. SAMPLE
  // rate, the same 5% as the goods, until an accountant confirms it.
  invoiceChargesGstRate: "5",
  // Every invoice email is copied here; Mailpit catches it.
  invoiceCopyEmail: "SAMPLE-invoices@sample.invalid",
};

// --- Batches and lab reports (tasks 3.1 to 3.4) ----------------------------
// Made-up batches for sample products. The report PDFs are generated below and
// stamped "SAMPLE, NOT A REAL TEST". SAMPLE-MIRCH-2612-01 is a draft with no
// report, to show that a batch can't be ready to sell without one.
// SAMPLE-DHANIYA-2612-01 has failed sample results, so it is FAILED; dhaniya
// is in the starter combo, so its newer batch SAMPLE-DHANIYA-2612-02 passed
// and is the one on sale. SAMPLE-JEERA-2612-01 (jeera is in no combo) is the
// "newest batch failed" case for testing.

type SampleBatch = {
  code: string;
  productSlug: string;
  productNameEn: string;
  productNameHi: string;
  rawLot: string;
  supplier: string;
  originEn: string;
  originHi: string;
  grindDate: string;
  packDate: string;
  bestBefore: string;
  pesticideResult: "NOT_TESTED" | "WITHIN_LIMITS" | "ABOVE_LIMITS";
  ethyleneOxideResult: "NOT_TESTED" | "NOT_DETECTED" | "DETECTED";
  withReport: boolean;
  failureReason?: string;
};

const SAMPLE_ORIGIN_EN = "SAMPLE-Hathras, Uttar Pradesh";
const SAMPLE_ORIGIN_HI = "SAMPLE-हाथरस, उत्तर प्रदेश";

const SAMPLE_BATCHES: SampleBatch[] = [
  {
    code: "SAMPLE-HALDI-2612-01",
    productSlug: "sample-haldi",
    productNameEn: "SAMPLE-Haldi (Turmeric)",
    productNameHi: "SAMPLE-हल्दी",
    rawLot: "SAMPLE-LOT-H-0112",
    supplier: "SAMPLE-Supplier A",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-02",
    packDate: "2026-12-04",
    bestBefore: "2027-12-03",
    pesticideResult: "WITHIN_LIMITS",
    ethyleneOxideResult: "NOT_DETECTED",
    withReport: true,
  },
  {
    code: "SAMPLE-HALDI-2611-01",
    productSlug: "sample-haldi",
    productNameEn: "SAMPLE-Haldi (Turmeric)",
    productNameHi: "SAMPLE-हल्दी",
    rawLot: "SAMPLE-LOT-H-0098",
    supplier: "SAMPLE-Supplier A",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-11-05",
    packDate: "2026-11-06",
    bestBefore: "2027-11-05",
    pesticideResult: "WITHIN_LIMITS",
    ethyleneOxideResult: "NOT_DETECTED",
    withReport: true,
  },
  {
    code: "SAMPLE-HING-2612-01",
    productSlug: "sample-hing",
    productNameEn: "SAMPLE-Hing (Asafoetida)",
    productNameHi: "SAMPLE-हींग",
    rawLot: "SAMPLE-LOT-G-0007",
    supplier: "SAMPLE-Supplier B",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-08",
    packDate: "2026-12-09",
    bestBefore: "2028-06-08",
    pesticideResult: "WITHIN_LIMITS",
    ethyleneOxideResult: "NOT_DETECTED",
    withReport: true,
  },
  {
    code: "SAMPLE-MIRCH-2612-01",
    productSlug: "sample-mirch",
    productNameEn: "SAMPLE-Lal Mirch (Red Chilli)",
    productNameHi: "SAMPLE-लाल मिर्च",
    rawLot: "SAMPLE-LOT-M-0031",
    supplier: "SAMPLE-Supplier C",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-15",
    packDate: "2026-12-16",
    bestBefore: "2027-12-15",
    pesticideResult: "NOT_TESTED",
    ethyleneOxideResult: "NOT_TESTED",
    withReport: false,
  },
  {
    code: "SAMPLE-DHANIYA-2612-01",
    productSlug: "sample-dhaniya",
    productNameEn: "SAMPLE-Dhaniya (Coriander)",
    productNameHi: "SAMPLE-धनिया",
    rawLot: "SAMPLE-LOT-D-0044",
    supplier: "SAMPLE-Supplier A",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-10",
    packDate: "2026-12-11",
    bestBefore: "2027-12-10",
    pesticideResult: "ABOVE_LIMITS",
    ethyleneOxideResult: "NOT_DETECTED",
    withReport: true,
    failureReason: "SAMPLE-Pesticide residues above FSSAI limits",
  },
  {
    code: "SAMPLE-DHANIYA-2612-02",
    productSlug: "sample-dhaniya",
    productNameEn: "SAMPLE-Dhaniya (Coriander)",
    productNameHi: "SAMPLE-धनिया",
    rawLot: "SAMPLE-LOT-D-0051",
    supplier: "SAMPLE-Supplier A",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-17",
    packDate: "2026-12-18",
    bestBefore: "2027-12-17",
    pesticideResult: "WITHIN_LIMITS",
    ethyleneOxideResult: "NOT_DETECTED",
    withReport: true,
  },
  {
    code: "SAMPLE-JEERA-2612-01",
    productSlug: "sample-jeera",
    productNameEn: "SAMPLE-Jeera (Cumin)",
    productNameHi: "SAMPLE-जीरा",
    rawLot: "SAMPLE-LOT-J-0019",
    supplier: "SAMPLE-Supplier B",
    originEn: SAMPLE_ORIGIN_EN,
    originHi: SAMPLE_ORIGIN_HI,
    grindDate: "2026-12-12",
    packDate: "2026-12-13",
    bestBefore: "2027-12-12",
    pesticideResult: "WITHIN_LIMITS",
    ethyleneOxideResult: "DETECTED",
    withReport: true,
    failureReason: "SAMPLE-Ethylene oxide detected",
  },
];

/** A one-page PDF with a few lines of Helvetica text, built by hand (no PDF library needed). */
function samplePdf(lines: string[]): Uint8Array<ArrayBuffer> {
  const escape = (line: string) => line.replace(/[\\()]/g, (c) => `\\${c}`);
  const text = lines
    .map((line, i) => `BT /F1 ${i === 0 ? 20 : 12} Tf 56 ${780 - i * 28} Td (${escape(line)}) Tj ET`)
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf) as Uint8Array<ArrayBuffer>;
}

function sampleReport(batch: SampleBatch): Uint8Array<ArrayBuffer> {
  const result = (value: string) => value.replaceAll("_", " ").toLowerCase();
  return samplePdf([
    "SAMPLE, NOT A REAL TEST",
    "SAMPLE-NABL Test Laboratory (made up for the dummy build)",
    `Batch: ${batch.code}`,
    `Product: ${batch.productNameEn}`,
    `Pesticide residues: ${result(batch.pesticideResult)}`,
    `Ethylene oxide: ${result(batch.ethyleneOxideResult)}`,
    "This document is sample data. It is not a lab report.",
  ]);
}

const sampleDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

// Three sample orders, so /admin/orders shows a paid, a failed and a
// refunded order straight away (task 2.3). Amounts are sample paise.
const SAMPLE_ORDERS = [
  {
    providerOrderId: "SAMPLE-order_paid",
    amountPaise: 14900,
    orderStatus: "paid",
    payment: { status: "captured", method: "upi_intent", providerPaymentId: "SAMPLE-pay_paid" },
  },
  {
    providerOrderId: "SAMPLE-order_failed",
    amountPaise: 29800,
    orderStatus: "failed",
    payment: {
      status: "failed",
      method: "card",
      providerPaymentId: "SAMPLE-pay_failed",
      failureReason: "SAMPLE-Card declined by the bank",
    },
  },
  {
    providerOrderId: "SAMPLE-order_refunded",
    amountPaise: 19900,
    orderStatus: "refunded",
    payment: {
      status: "refunded",
      method: "netbanking",
      providerPaymentId: "SAMPLE-pay_refunded",
      providerRefundId: "SAMPLE-rfnd_refunded",
    },
  },
] as const;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    for (const [key, value] of Object.entries(SAMPLE_SETTINGS)) {
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }
    console.log(`Seeded ${Object.keys(SAMPLE_SETTINGS).length} sample settings.`);

    for (const sample of SAMPLE_BATCHES) {
      const { withReport, failureReason, grindDate, packDate, bestBefore, ...fields } = sample;
      const report = withReport
        ? {
            reportPdf: sampleReport(sample),
            reportFileName: `${sample.code}-lab-report.pdf`,
            reportUploadedAt: sampleDate(packDate),
          }
        : { reportPdf: null, reportFileName: null, reportUploadedAt: null };
      const data = {
        ...fields,
        grindDate: sampleDate(grindDate),
        packDate: sampleDate(packDate),
        bestBefore: sampleDate(bestBefore),
        ...report,
        status: failureReason ? ("FAILED" as const) : withReport ? ("READY_TO_SELL" as const) : ("DRAFT" as const),
        failureReason: failureReason ?? null,
      };
      await prisma.batch.upsert({ where: { code: sample.code }, update: data, create: data });
    }
    console.log(`Seeded ${SAMPLE_BATCHES.length} sample batches.`);

    let created = 0;
    for (const sample of SAMPLE_ORDERS) {
      const exists = await prisma.payment.findUnique({
        where: { providerOrderId: sample.providerOrderId },
      });
      if (exists) continue;
      const { status, method, providerPaymentId, ...rest } = sample.payment;
      await prisma.order.create({
        data: {
          amountPaise: sample.amountPaise,
          status: sample.orderStatus,
          customerPhone: "SAMPLE-9000000001",
          note: "SAMPLE-seeded order",
          payments: {
            create: {
              provider: "mock",
              providerOrderId: sample.providerOrderId,
              providerPaymentId,
              status,
              method,
              amountPaise: sample.amountPaise,
              failureReason: "failureReason" in rest ? rest.failureReason : null,
              providerRefundId: "providerRefundId" in rest ? rest.providerRefundId : null,
              refundedAt: status === "refunded" ? new Date() : null,
            },
          },
        },
      });
      created += 1;
    }
    console.log(`Seeded ${created} sample orders (${SAMPLE_ORDERS.length - created} already there).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
