import type { Metadata } from "next";
import { connection } from "next/server";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { PrivacyNotice } from "@/components/checkout/PrivacyNotice";
import { getPrivacyContact } from "@/lib/legal/privacy-contact";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Preview of the checkout privacy notice (task 4.3), so it can be reviewed
 * and tested before checkout (task 2.4) exists. Remove this page once
 * checkout shows the notice.
 */
export default function PrivacyNoticePreviewPage({
  params,
}: PageProps<"/[locale]/preview/privacy-notice">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("PrivacyNoticePreview");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
      <p className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm" role="note">
        {t("note")}
      </p>
      <form>
        <Suspense fallback={null}>
          <NoticeWithContact />
        </Suspense>
      </form>
    </main>
  );
}

async function NoticeWithContact() {
  await connection(); // the contact comes from the database at request time
  const contact = await getPrivacyContact();
  return <PrivacyNotice contact={contact} />;
}
