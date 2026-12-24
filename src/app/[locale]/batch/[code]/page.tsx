import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BatchNotFound } from "@/components/batches/BatchNotFound";
import { BatchNotOnSale } from "@/components/batches/BatchNotOnSale";
import { SampleTag } from "@/components/ui/sample-tag";
import { type Locale, routing } from "@/i18n/routing";
import { batchCodeForDisplay, batchCodeFromPath, isValidBatchCode } from "@/lib/batches/code";
import { formatBatchDate, origin, productName } from "@/lib/batches/format";
import { getPublicBatch, type PublicBatch } from "@/lib/batches/public";

// Public batch page (task 3.3), opened from the QR code on the pack:
// /batch/<code> goes to /en/batch/<code> or /hi/batch/<code>.
export default function BatchPage({ params }: PageProps<"/[locale]/batch/[code]">) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-6 px-4 py-8">
      <Suspense fallback={<BatchLoading />}>
        <BatchDetails params={params} />
      </Suspense>
    </main>
  );
}

type Params = PageProps<"/[locale]/batch/[code]">["params"];

async function readParams(params: Params): Promise<{ locale: Locale; code: string }> {
  const { locale, code } = await params;
  return {
    locale: hasLocale(routing.locales, locale) ? locale : routing.defaultLocale,
    code: batchCodeFromPath(code),
  };
}

// The fallback is static (it is prerendered before the code is known), so it
// shows a placeholder rather than text in one language.
function BatchLoading() {
  return <div aria-busy="true" className="h-40 animate-pulse rounded-md bg-foreground/10" />;
}

async function BatchDetails({ params }: { params: Params }) {
  const { locale, code } = await readParams(params);
  setRequestLocale(locale);
  const batch = isValidBatchCode(code) ? await getPublicBatch(code) : null;
  if (!batch) {
    return <BatchNotFound code={batchCodeForDisplay(code)} locale={locale} />;
  }
  if (batch.status === "FAILED") {
    return <BatchNotOnSale code={batch.code} locale={locale} />;
  }

  const t = await getTranslations({ locale, namespace: "Batch" });
  const reportHref = `/api/batches/${encodeURIComponent(batch.code)}/report`;
  const facts: [string, string][] = [
    [t("product"), productName(batch, locale)],
    [t("origin"), origin(batch, locale)],
    [t("grindDate"), formatBatchDate(batch.grindDate, locale)],
    [t("packDate"), formatBatchDate(batch.packDate, locale)],
    [t("bestBefore"), formatBatchDate(batch.bestBefore, locale)],
  ];

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        {/* Every value on this page is sample data in the dummy build (plan: "Marked on screen"). */}
        <SampleTag />
        <h1 className="text-2xl font-bold break-words sm:text-3xl">{t("heading", { code: batch.code })}</h1>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row">
        <a
          href={reportHref}
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-4 py-3 font-semibold text-white"
        >
          {t("viewReport")}
        </a>
        <a
          href={`${reportHref}?download=1`}
          download
          className="inline-flex min-h-12 items-center justify-center rounded-md border border-foreground/30 px-4 py-3 font-semibold"
        >
          {t("downloadReport")}
        </a>
      </div>

      <section aria-labelledby="batch-summary" className="flex flex-col gap-3">
        <h2 id="batch-summary" className="text-xl font-semibold">
          {t("summaryHeading")}
        </h2>
        {/* The summary is always shown in both languages, as the plan asks. */}
        <Summary batch={batch} locale="hi" />
        <Summary batch={batch} locale="en" />
      </section>
    </>
  );
}

async function Summary({ batch, locale }: { batch: PublicBatch; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Batch" });
  return (
    <p lang={locale} className="rounded-md border border-foreground/15 p-3">
      {t("summary", {
        code: batch.code,
        product: productName(batch, locale),
        origin: origin(batch, locale),
        pesticide: t(`pesticide.${batch.pesticideResult}`),
        eto: t(`eto.${batch.ethyleneOxideResult}`),
      })}
    </p>
  );
}
