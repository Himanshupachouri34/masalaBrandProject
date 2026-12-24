import { connection } from "next/server";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { PrivacyNotice } from "@/components/checkout/PrivacyNotice";
import { getPrivacyContact } from "@/lib/legal/privacy-contact";
import { CheckoutForm } from "./checkout-form";

export default function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Checkout");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="text-sm">{t("noSignUp")}</p>
      <CheckoutForm
        privacyNotice={
          <Suspense fallback={null}>
            <NoticeWithContact />
          </Suspense>
        }
      />
    </main>
  );
}

/** Privacy notice from task 4.3, with its marketing box unticked, inside the form above Pay. */
async function NoticeWithContact() {
  await connection(); // the contact comes from the database at request time
  const contact = await getPrivacyContact();
  return <PrivacyNotice contact={contact} />;
}
