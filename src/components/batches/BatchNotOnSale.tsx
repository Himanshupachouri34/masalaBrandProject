import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getSiteSetting } from "@/lib/settings/site-settings";
import { chatHref } from "@/lib/whatsapp";

/**
 * Batch page for a FAILED batch (Tech Lead's rule): it says the batch isn't
 * on sale and offers WhatsApp help (chatHref from task 5.1: a sample number
 * opens the local sample chat page, never wa.me). No report or results are shown.
 */
export async function BatchNotOnSale({ code, locale }: { code: string; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Batch" });
  const href = chatHref((await getSiteSetting("whatsappNumber")) ?? "", t("notOnSaleWhatsappText", { code }), locale);

  return (
    <section aria-labelledby="batch-not-on-sale" className="flex flex-col gap-3">
      <h1 id="batch-not-on-sale" className="text-2xl font-bold break-words">
        {t("notOnSaleHeading", { code })}
      </h1>
      <p>{t("notOnSaleBody")}</p>
      {href && (
        <a
          href={href}
          rel="noopener"
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#1f7a3a] px-4 py-3 font-semibold text-white"
        >
          {t("whatsapp")}
        </a>
      )}
    </section>
  );
}
