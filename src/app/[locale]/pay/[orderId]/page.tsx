import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { PayPanel } from "@/components/pay/PayPanel";
import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { formatInr } from "@/lib/money/gst";
import { canStartPayment, orderReference } from "@/lib/payments/status";

// /[locale]/pay/[orderId]: the payment step of checkout (task 2.3).
// The cart (2.1) and guest checkout (2.4) send the customer here.
export default function PayPage({ params }: PageProps<"/[locale]/pay/[orderId]">) {
  return (
    <main className="mx-auto flex w-full max-w-screen-sm flex-1 flex-col gap-4 px-4 py-8">
      <Suspense fallback={<p aria-busy="true">…</p>}>
        <PayContent params={params} />
      </Suspense>
    </main>
  );
}

async function PayContent({ params }: { params: PageProps<"/[locale]/pay/[orderId]">["params"] }) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);
  await connection();
  const t = await getTranslations("Pay");

  const order = await getPrisma().order.findUnique({ where: { id: orderId } });
  if (!order) {
    return <p role="alert">{t("notFound")}</p>;
  }

  const reference = orderReference(order.number);
  const amount = formatInr(order.amountPaise, locale === "hi" ? "hi" : "en");

  return (
    <>
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <dl className="grid grid-cols-2 gap-2 rounded-md border border-foreground/15 p-4">
        <dt className="text-sm">{t("orderLabel")}</dt>
        <dd className="text-right font-medium">{reference}</dd>
        <dt className="text-sm">{t("amountDue")}</dt>
        <dd className="text-right text-lg font-bold" data-testid="amount-due">
          {amount}
        </dd>
      </dl>
      {canStartPayment(order.status) ? (
        <PayPanel
          orderId={order.id}
          amountLabel={amount}
          reference={reference}
          provider={getEnv().PAYMENT_PROVIDER}
        />
      ) : (
        <p role="status" className="rounded-md bg-foreground/5 p-3">
          {order.status === "paid"
            ? t("alreadyPaid")
            : order.status === "cod_pending"
              ? t("codPending")
              : t("alreadyRefunded")}
        </p>
      )}
    </>
  );
}
