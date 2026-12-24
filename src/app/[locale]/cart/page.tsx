import { getTranslations, setRequestLocale } from "next-intl/server";
import type { CartLine } from "@/lib/cart/pricing";
import { getSavedCartStore } from "@/lib/cart/server";
import { CartView } from "./cart-view";

export default async function CartPage({ params, searchParams }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Cart");

  // /en/cart?cart=<token> reopens a saved cart, e.g. from the reminder email.
  const { cart: token } = await searchParams;
  let restore: CartLine[] | null | undefined;
  if (typeof token === "string") {
    restore = await getSavedCartStore().load(token);
  }

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <CartView restore={restore} />
    </main>
  );
}
