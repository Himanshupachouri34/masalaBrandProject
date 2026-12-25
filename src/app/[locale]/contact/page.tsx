import type { Metadata } from "next";
import { connection } from "next/server";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { languageAlternates } from "@/i18n/alternates";
import { Suspense, use } from "react";
import { BusinessDetailList, DETAIL_GROUPS, type DetailGroup } from "@/components/legal/business-details";
import { getBusinessDetails } from "@/lib/legal/business-details";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const [t, brand] = await Promise.all([
    getTranslations({ locale, namespace: "Contact" }),
    getTranslations({ locale, namespace: "Brand" }),
  ]);
  return { title: `${t("title")} | ${brand("name")}`, alternates: languageAlternates(locale, "/contact") };
}

/**
 * Contact page (task 4.2): every business detail the footer shows, with
 * room to read them on a phone. Values come from the database at request
 * time, so the headings and intro are prerendered and the details stream in.
 */
export default function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Contact");
  const labels = useTranslations("BusinessDetails");

  return (
    <main id="main" className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
      <p className="text-lg">{t("intro")}</p>
      {(Object.keys(DETAIL_GROUPS) as DetailGroup[]).map((group) => (
        <section
          key={group}
          aria-labelledby={`contact-${group}`}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4"
        >
          <h2 id={`contact-${group}`} className="text-xl font-bold">
            {labels(`headings.${group}`)}
          </h2>
          {group === "grievance" ? <p>{t("grievanceIntro")}</p> : null}
          <Suspense fallback={<p className="text-sm text-muted">{t("loading")}</p>}>
            <Details group={group} locale={locale} />
          </Suspense>
        </section>
      ))}
    </main>
  );
}

async function Details({ group, locale }: { group: DetailGroup; locale: string }) {
  await connection(); // the details come from the database at request time
  const details = await getBusinessDetails();
  return <BusinessDetailList group={group} details={details} locale={locale} className="text-base" />;
}
