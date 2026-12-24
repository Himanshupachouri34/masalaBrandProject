import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { CartView } from "./cart-view";

export default function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Cart");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <CartView />
    </main>
  );
}
