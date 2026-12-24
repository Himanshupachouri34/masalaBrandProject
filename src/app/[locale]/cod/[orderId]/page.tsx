import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { getPrisma } from "@/lib/db/prisma";
import { formatInr } from "@/lib/money/gst";
import { orderReference } from "@/lib/payments/status";
import { CodConfirmForm } from "./cod-confirm-form";

// /[locale]/cod/[orderId]: the shopper enters the code from their email to
// confirm a cash-on-delivery order before it is dispatched (task 2.7).
export default function CodConfirmPage({ params }: PageProps<"/[locale]/cod/[orderId]">) {
  return (
    <main className="mx-auto flex w-full max-w-screen-sm flex-1 flex-col gap-4 px-4 py-8">
      <Suspense fallback={<p aria-busy="true">…</p>}>
        <CodContent params={params} />
      </Suspense>
    </main>
  );
}

async function CodContent({ params }: { params: PageProps<"/[locale]/cod/[orderId]">["params"] }) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);
  await connection();
  const t = await getTranslations("Cod");
  const order = await getPrisma().order.findUnique({ where: { id: orderId } });
  if (!order || order.paymentMethod !== "cod") return <p role="alert">{t("notFound")}</p>;

  return (
    <>
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p>
        {t("placed", {
          order: orderReference(order.number),
          total: formatInr(order.amountPaise, locale === "hi" ? "hi" : "en"),
        })}
      </p>
      {order.codConfirmedAt ? <p role="status">{t("confirmed")}</p> : <CodConfirmForm orderId={order.id} />}
    </>
  );
}
