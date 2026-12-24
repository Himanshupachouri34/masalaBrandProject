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

  // Cash on delivery (task 2.7): OFF by default. Switch on at /admin/cod.
  // Sample ₹30 fee, ₹2,000 order cap, one sample blocked pincode.
  codEnabled: "SAMPLE-false",
  codFeePaise: "SAMPLE-3000",
  codMaxOrderPaise: "SAMPLE-200000",
  codBlockedPincodes: "SAMPLE-400001",

  // Named in the checkout privacy notice (task 4.3).
  privacyContactName: "SAMPLE-Privacy Officer",
  privacyContactEmail: "SAMPLE-privacy@sample.invalid",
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
