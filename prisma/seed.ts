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
import { SAMPLE_TRACKING_ORDERS } from "../src/lib/tracking/sample-orders";

const SAMPLE_SETTINGS: Record<string, string> = {
  brandName: "SAMPLE-Masala Co.",
  supportEmail: "SAMPLE-support@sample.invalid",
  whatsappNumber: "SAMPLE-919000000000",
  // Default amount for "Create a test order" in /admin/orders (₹149.00).
  "SAMPLE-testOrderAmountPaise": "14900",
  // Named in the checkout privacy notice (task 4.3).
  privacyContactName: "SAMPLE-Privacy Officer",
  privacyContactEmail: "SAMPLE-privacy@sample.invalid",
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

    // Mock courier bookings for the sample tracking orders (task 5.3). The
    // orders themselves are in src/lib/tracking/sample-orders.ts until F3.
    // Booking times count back from now, so reseeding starts them again.
    let booked = 0;
    for (const order of SAMPLE_TRACKING_ORDERS) {
      if (!order.shipment) continue;
      const data = {
        orderNumber: order.orderNumber,
        toName: "SAMPLE-Customer",
        toPhone: order.phone,
        toLines: ["SAMPLE-Address line 1"],
        toPincode: order.shipment.pincode,
        weightGrams: 500,
        codAmount: 0,
        createdAt: new Date(Date.now() - order.shipment.bookedMinutesAgo * 60_000),
      };
      await prisma.mockCourierShipment.upsert({
        where: { awb: order.shipment.awb },
        update: data,
        create: { awb: order.shipment.awb, ...data },
      });
      booked += 1;
    }
    console.log(`Seeded ${booked} sample courier bookings.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
