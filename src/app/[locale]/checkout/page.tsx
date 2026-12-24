import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "./checkout-form";

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Checkout");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="text-sm">{t("noSignUp")}</p>
      <CheckoutForm />
    </main>
  );
}
