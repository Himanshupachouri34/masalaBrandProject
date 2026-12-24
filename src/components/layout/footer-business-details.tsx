import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { BusinessDetailList, DETAIL_GROUPS } from "@/components/legal/business-details";
import { getBusinessDetails } from "@/lib/legal/business-details";
import { CONTACT_PATH } from "@/lib/legal/paths";
import { FooterLink, FooterSection } from "./site-footer";

/**
 * The footer's contact, business and grievance officer sections (task 4.2).
 * Render it inside <Suspense>: it reads the database at request time, so
 * the rest of the page can still be prerendered.
 */
export async function FooterBusinessDetails() {
  await connection();
  const [details, locale, t] = await Promise.all([
    getBusinessDetails(),
    getLocale(),
    getTranslations("BusinessDetails"),
  ]);

  return (
    <>
      {(Object.keys(DETAIL_GROUPS) as (keyof typeof DETAIL_GROUPS)[]).map((group) => (
        <FooterSection key={group} title={t(`headings.${group}`)}>
          <BusinessDetailList group={group} details={details} locale={locale} />
          {group === "contact" ? (
            <FooterLink href={CONTACT_PATH}>{t("allContactDetails")}</FooterLink>
          ) : null}
        </FooterSection>
      ))}
    </>
  );
}
