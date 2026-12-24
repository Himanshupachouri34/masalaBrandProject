import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { getPrisma } from "@/lib/db/prisma";
import { orderReference } from "@/lib/payments/status";

// /[locale]/pay/[orderId]/result: what happened to the payment, read from
// the database (which the server filled in from the gateway).
export default function PayResultPage({ params }: PageProps<"/[locale]/pay/[orderId]/result">) {
  return (
    <main className="mx-auto flex w-full max-w-screen-sm flex-1 flex-col gap-4 px-4 py-8">
      <Suspense fallback={<p aria-busy="true">…</p>}>
        <ResultContent params={params} />
      </Suspense>
    </main>
  );
}

const buttonClass =
  "inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-6 font-semibold text-white";

async function ResultContent({
  params,
}: {
  params: PageProps<"/[locale]/pay/[orderId]/result">["params"];
}) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);
  await connection();
  const t = await getTranslations("Pay");

  const order = await getPrisma().order.findUnique({
    where: { id: orderId },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) {
    return <p role="alert">{t("notFound")}</p>;
  }
  const reference = orderReference(order.number);
  const latest = order.payments[0];

  switch (order.status) {
    case "paid":
      return (
        <section role="status" data-testid="pay-result" data-status="paid">
          <h1 className="text-2xl font-bold">{t("result.paidTitle")}</h1>
          <p className="mt-2">{t("result.paidBody", { reference })}</p>
        </section>
      );
    case "cod_pending":
      return (
        <section role="status" data-testid="pay-result" data-status="cod_pending">
          <h1 className="text-2xl font-bold">{t("result.codTitle")}</h1>
          <p className="mt-2">{t("result.codBody", { reference })}</p>
        </section>
      );
    case "refunded":
      return (
        <section role="status" data-testid="pay-result" data-status="refunded">
          <h1 className="text-2xl font-bold">{t("result.refundedTitle")}</h1>
          <p className="mt-2">{t("result.refundedBody", { reference })}</p>
        </section>
      );
    case "failed":
      return (
        <section role="alert" data-testid="pay-result" data-status="failed" className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">{t("result.failedTitle")}</h1>
          <p>{t("result.failedBody", { reference })}</p>
          {latest?.failureReason ? (
            <p className="text-sm">{t("result.failedReason", { reason: latest.failureReason })}</p>
          ) : null}
          <Link href={`/pay/${order.id}`} className={buttonClass}>
            {t("result.tryAgain")}
          </Link>
        </section>
      );
    case "pending":
      return (
        <section role="status" data-testid="pay-result" data-status="pending" className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">{t("result.pendingTitle")}</h1>
          <p>{t("result.pendingBody")}</p>
          {/* A full reload, so the page reads the latest status from the server. */}
          <a href={`/${locale}/pay/${order.id}/result`} className={buttonClass}>
            {t("result.refresh")}
          </a>
          <Link href={`/pay/${order.id}`} className="min-h-12 py-3 text-center underline">
            {t("result.tryAgain")}
          </Link>
        </section>
      );
  }
}
