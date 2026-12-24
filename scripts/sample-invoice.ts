/**
 * Issues a GST invoice for a made-up SAMPLE test order and emails it to
 * Mailpit, so the invoice can be checked before payments (2.3) call it.
 *
 * Run with: npm run invoice:sample   then open http://localhost:8025
 * Pass --other-state to invoice a buyer outside Uttar Pradesh (IGST), and
 * --cod for a cash-on-delivery order with a COD fee line.
 */
import "dotenv/config";
import { getPrisma } from "@/lib/db/prisma";
import { invoiceConfirmedOrder } from "@/lib/invoice";

async function main() {
  const otherState = process.argv.includes("--other-state");
  const cod = process.argv.includes("--cod");
  const outcome = await invoiceConfirmedOrder({
    orderRef: `SAMPLE-ORDER-${Date.now()}`,
    buyer: {
      name: "SAMPLE-Test Customer",
      email: "SAMPLE-customer@sample.invalid",
      phone: "SAMPLE-9000000001",
      addressLines: ["SAMPLE-12 Test Lane"],
      pincode: otherState ? "400001" : "204101",
      stateCode: otherState ? "27" : "09",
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
        description: "SAMPLE-Kashmiri Mirch Powder 200 g",
        hsn: "SAMPLE-0904",
        quantity: 1,
        unitPriceInclusive: 19900,
        gstRate: 5,
      },
    ],
    shippingInclusive: 4900,
    ...(cod
      ? { payment: { mode: "cod" as const }, codFeeInclusive: 4900 }
      : { payment: { mode: "prepaid" as const, method: "UPI" } }),
  });
  console.log(
    `Invoice ${outcome.invoice.number} for ${outcome.invoice.orderRef}: ` +
      `${outcome.emailed ? "emailed" : "already emailed"}. Open http://localhost:8025`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => getPrisma().$disconnect());
