import { connection } from "next/server";
import { Suspense } from "react";
import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { formatInr } from "@/lib/money/gst";
import { canRefund, canStartPayment, orderReference, type OrderStatus } from "@/lib/payments/status";
import { CreateTestOrderForm, RefundButton } from "./forms";

// /admin/orders: every order with its payment state (task 2.3).
export default function AdminOrdersPage() {
  return (
    <main className="mx-auto flex w-full max-w-screen-lg flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="mt-1 text-sm">Test-mode payments only. No real money moves.</p>
      </div>
      <Suspense fallback={<p aria-busy="true">Loading orders…</p>}>
        <OrdersContent />
      </Suspense>
    </main>
  );
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Waiting for payment",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900 border-amber-300",
  paid: "bg-green-100 text-green-900 border-green-300",
  failed: "bg-red-100 text-red-900 border-red-400",
  refunded: "bg-slate-200 text-slate-900 border-slate-400",
};

const METHOD_LABEL: Record<string, string> = {
  upi_intent: "UPI app",
  upi_qr: "UPI QR",
  upi_collect: "UPI ID",
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  unknown: "Other",
};

async function OrdersContent() {
  await connection();
  const prisma = getPrisma();
  const [orders, testAmount] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { payments: { orderBy: { createdAt: "desc" } } },
    }),
    prisma.siteSetting.findUnique({ where: { key: "SAMPLE-testOrderAmountPaise" } }),
  ]);
  // Task 2.5: which of these orders already have a GST invoice.
  const invoices = await prisma.invoice.findMany({
    where: { orderRef: { in: orders.map((order) => orderReference(order.number)) } },
    select: { orderRef: true, number: true },
  });
  const invoiceNumbers = new Map(invoices.map((invoice) => [invoice.orderRef, invoice.number]));
  const defaultRupees = Number(testAmount?.value ?? 14900) / 100;

  return (
    <>
      <section className="rounded-md border border-foreground/15 p-4">
        <h2 className="font-semibold">Try a payment</h2>
        <p className="mb-3 text-sm">
          Until the cart is built, create a sample order here and open its pay page. Gateway:{" "}
          <strong>{getEnv().PAYMENT_PROVIDER}</strong>.
        </p>
        <CreateTestOrderForm defaultRupees={defaultRupees} />
      </section>

      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Orders">
          {orders.map((order) => {
            const reference = orderReference(order.number);
            const latest = order.payments[0];
            const invoiceNumber = invoiceNumbers.get(reference);
            return (
              <li
                key={order.id}
                data-testid="order-row"
                data-reference={reference}
                data-status={order.status}
                className={`flex flex-col gap-2 rounded-md border-l-8 border p-4 sm:flex-row sm:items-center sm:justify-between ${STATUS_STYLE[order.status]}`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{reference}</span>
                    <span className="rounded-full border px-2 py-0.5 text-sm font-semibold">
                      {STATUS_LABEL[order.status]}
                    </span>
                  </div>
                  <span className="text-lg font-bold">{formatInr(order.amountPaise)}</span>
                  <span className="text-sm">
                    {latest?.method ? METHOD_LABEL[latest.method] : "No method yet"}
                    {" · "}
                    {order.payments.length} attempt{order.payments.length === 1 ? "" : "s"}
                    {" · "}
                    {order.updatedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </span>
                  {order.status === "failed" && latest?.failureReason ? (
                    <span className="text-sm font-medium">Reason: {latest.failureReason}</span>
                  ) : null}
                  {order.status === "refunded" && latest?.refundedAt ? (
                    <span className="text-sm">
                      Refunded{" "}
                      {latest.refundedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {canStartPayment(order.status) ? (
                    <a
                      href={`/en/pay/${order.id}`}
                      className="inline-flex min-h-12 items-center rounded-md border border-foreground/30 px-4 font-medium"
                    >
                      Open pay page
                    </a>
                  ) : null}
                  {invoiceNumber ? (
                    <a
                      href={`/admin/orders/${order.id}/invoice`}
                      download
                      data-testid="download-invoice"
                      aria-label={`Download invoice ${invoiceNumber} for ${reference}`}
                      className="inline-flex min-h-12 items-center rounded-md border border-foreground/30 px-4 font-medium"
                    >
                      Download invoice
                    </a>
                  ) : null}
                  {canRefund(order.status) ? (
                    <RefundButton orderId={order.id} reference={reference} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
