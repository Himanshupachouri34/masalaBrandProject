import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BatchLookupForm } from "@/components/batches/BatchLookupForm";
import { SampleTag } from "@/components/ui/sample-tag";
import { Link } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { formatBatchDate } from "@/lib/batches/format";
import { listPublicReports } from "@/lib/batches/public";
import { groupReportsByProduct } from "@/lib/batches/reports";

// Lab reports list (task 3.4): every ready batch, grouped by product and
// newest first, plus the batch-number box. ?product=<slug> shows one
// product, for the link on each product page.
export default function LabReportsPage(props: PageProps<"/[locale]/lab-reports">) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-6 px-4 py-8">
      <Suspense>
        <LabReports {...props} />
      </Suspense>
    </main>
  );
}

async function LabReports({ params, searchParams }: PageProps<"/[locale]/lab-reports">) {
  const { locale: requested } = await params;
  const locale: Locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  setRequestLocale(locale);
  const { product, invalid } = await searchParams;
  const productSlug = typeof product === "string" && product ? product : undefined;
  const invalidCode = typeof invalid === "string" && invalid ? invalid.slice(0, 60) : undefined;

  const t = await getTranslations({ locale, namespace: "LabReports" });
  const groups = groupReportsByProduct(await listPublicReports(productSlug));

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        {/* The batches and reports listed are sample data in the dummy build. */}
        <SampleTag />
        <h1 className="text-2xl font-bold sm:text-3xl">{t("heading")}</h1>
      </div>
      <p>{t("intro")}</p>
      {invalidCode && (
        <p role="alert" className="rounded-md border border-red-700/40 bg-red-50 p-3 text-red-900">
          {t("invalidCode", { code: invalidCode })}
        </p>
      )}
      <BatchLookupForm locale={locale} defaultCode={invalidCode} />

      {productSlug && (
        <p>
          <Link className="underline" href="/lab-reports" locale={locale}>
            {t("allProducts")}
          </Link>
        </p>
      )}

      {groups.length === 0 ? (
        <p>{t("empty")}</p>
      ) : (
        groups.map((group) => (
          <section key={group.productSlug} aria-labelledby={`reports-${group.productSlug}`}>
            <h2 id={`reports-${group.productSlug}`} className="text-xl font-semibold">
              {locale === "hi" ? group.productNameHi : group.productNameEn}
            </h2>
            <ul className="mt-2 divide-y divide-foreground/15 border-y border-foreground/15">
              {group.batches.map((batch) => (
                <li key={batch.code}>
                  <Link
                    locale={locale}
                    className="flex min-h-12 flex-col justify-center py-3"
                    href={`/batch/${encodeURIComponent(batch.code)}`}
                  >
                    <span className="font-semibold">{batch.code}</span>
                    <span className="text-sm">
                      {t("packedOn", { date: formatBatchDate(batch.packDate, locale) })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
