import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { getSavedCartStore } from "@/lib/cart/server";
import { CartView } from "./cart-view";

export default function CartPage({ params, searchParams }: PageProps<"/[locale]/cart">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Cart");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <Suspense fallback={<CartView />}>
        <CartWithSavedLink searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/**
 * /en/cart?cart=<token> reopens a saved cart, e.g. from the reminder email.
 * Reading the link is request-time work, so it sits inside Suspense
 * (the app runs with cacheComponents).
 */
async function CartWithSavedLink({ searchParams }: Pick<PageProps<"/[locale]/cart">, "searchParams">) {
  const { cart: token } = await searchParams;
  if (typeof token !== "string") return <CartView />;
  const restore = await getSavedCartStore().load(token);
  return <CartView restore={restore} />;
}
