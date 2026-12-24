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
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
