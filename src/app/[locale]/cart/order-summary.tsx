"use client";

import { useLocale, useTranslations } from "next-intl";
import type { CartTotals } from "@/lib/cart/pricing";
import { formatInr } from "@/lib/money/gst";

/**
 * The full total, with shipping and every fee, shown before the pay
 * button. Checkout (2.4) shows this same summary right above Pay.
 */
export function OrderSummary({ totals }: { totals: CartTotals }) {
  const t = useTranslations("Cart");
  const locale = useLocale() === "hi" ? "hi" : "en";
  const inr = (paise: number) => formatInr(paise, locale);

  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-base" data-testid="order-summary">
      <dt>{t("subtotal")}</dt>
      <dd className="text-right">{inr(totals.subtotalPaise)}</dd>
      <dt>{t("shipping")}</dt>
      <dd className="text-right">{totals.shippingPaise === 0 ? t("shippingFree") : inr(totals.shippingPaise)}</dd>
      {totals.fees.map((fee) => (
        <FeeRow key={fee.code} code={fee.code} amount={inr(fee.amountPaise)} />
      ))}
      <dt className="mt-2 border-t border-foreground/20 pt-2 text-lg font-bold">{t("total")}</dt>
      <dd className="mt-2 border-t border-foreground/20 pt-2 text-right text-lg font-bold" data-testid="order-total">
        {inr(totals.totalPaise)}
      </dd>
      <dd className="col-span-2 text-sm" data-testid="gst-included">
        {t("gstIncluded", { rate: totals.gst.ratePercent, amount: inr(totals.gst.totalPaise) })}
      </dd>
      <dd className="col-span-2 text-sm opacity-80">{t("totalNote")}</dd>
    </dl>
  );
}

function FeeRow({ code, amount }: { code: string; amount: string }) {
  const t = useTranslations("Cart.fees");
  return (
    <>
      <dt>{t.has(code) ? t(code) : code}</dt>
      <dd className="text-right">{amount}</dd>
    </>
  );
}
