import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSiteSetting } from "@/lib/settings/site-settings";
import { chatHref } from "@/lib/whatsapp";
import { BatchLookupForm } from "./BatchLookupForm";

/** Shown for a batch code that isn't known or isn't public (3.3 acceptance). */
export async function BatchNotFound({ code, locale }: { code: string; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Batch" });
  const tReports = await getTranslations({ locale, namespace: "LabReports" });
  const href = chatHref((await getSiteSetting("whatsappNumber")) ?? "", t("whatsappText", { code }), locale);

  return (
    <section aria-labelledby="batch-not-found" className="flex flex-col gap-3">
      <h1 id="batch-not-found" className="text-2xl font-bold break-words">
        {t("notFoundHeading", { code })}
      </h1>
      <p>{t("notFoundBody")}</p>
      {href && (
        <a
          href={href}
          rel="noopener"
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#1f7a3a] px-4 py-3 font-semibold text-white"
        >
          {t("whatsapp")}
        </a>
      )}
      <BatchLookupForm locale={locale} />
      <Link className="underline" href="/lab-reports" locale={locale}>
        {tReports("browseAll")}
      </Link>
    </section>
  );
}
