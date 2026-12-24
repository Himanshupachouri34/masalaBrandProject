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
  // One GST rate for goods, shipping and the COD fee (dummy default 5%).
  gstRatePercent: "SAMPLE-5",

  // Cash on delivery (task 2.7): OFF by default. Switch on at /admin/cod.
  // Sample ₹30 fee, ₹2,000 order cap, one sample blocked pincode.
  // Each mock-courier pincode triggers at most one COD rule:
  //   204101 and 560001 COD offered · 400001 courier can't collect cash ·
  //   110001 on this block list.
  codEnabled: "SAMPLE-false",
  codFeePaise: "SAMPLE-3000",
  codMaxOrderPaise: "SAMPLE-200000",
  codBlockedPincodes: "SAMPLE-110001",

  // Starter combo (task 2.2): one 300 g combo pack made of one 100 g pack
  // each of haldi, mirch and dhaniya. Combo stock is the lowest stock of its
  // parts; buying one takes one of each. SKUs follow F4's sample catalogue.
  starterComboSku: "SAMPLE-COMBO-300",
  starterComboParts: "SAMPLE-HALDI-100:1,SAMPLE-MIRCH-100:1,SAMPLE-DHANIYA-100:1",

  // Default amount for "Create a test order" in /admin/orders (₹149.00).
  "SAMPLE-testOrderAmountPaise": "14900",

  // Named in the checkout privacy notice (task 4.3).
  privacyContactName: "SAMPLE-Privacy Officer",
  privacyContactEmail: "SAMPLE-privacy@sample.invalid",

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
  // Every invoice email is copied here; Mailpit catches it.
  invoiceCopyEmail: "SAMPLE-invoices@sample.invalid",
};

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
