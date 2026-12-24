"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { CartLine, CartProblem, CartTotals } from "@/lib/cart/pricing";
import { removeFromCart, replaceCart, setCartQuantity, useCartLines } from "@/lib/cart/use-cart";
import { MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import { Link } from "@/i18n/navigation";
import { formatInr } from "@/lib/money/gst";
import { priceCartAction } from "./actions";
import { FreeShippingBar } from "./free-shipping-bar";
import { OrderSummary } from "./order-summary";

type Priced = { key: string; totals: CartTotals } | { key: string; error: true };

/**
 * `restore`: lines of a saved cart reopened from a link (null when the link
 * was unknown or expired, undefined when there was no link).
 */
export function CartView({ restore }: { restore?: CartLine[] | null }) {
  const t = useTranslations("Cart");
  const locale = useLocale() === "hi" ? "hi" : "en";

  useEffect(() => {
    if (restore === undefined) return;
    if (restore) replaceCart(restore);
    // Drop the token from the address bar so it isn't shared by accident.
    const url = new URL(window.location.href);
    url.searchParams.delete("cart");
    window.history.replaceState(null, "", url);
  }, [restore]);

  const lines = useCartLines();
  const key = JSON.stringify(lines);
  const [priced, setPriced] = useState<Priced | null>(null);

  useEffect(() => {
    let cancelled = false;
    priceCartAction(JSON.parse(key))
      .then((totals) => !cancelled && setPriced({ key, totals }))
      .catch(() => !cancelled && setPriced({ key, error: true }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  const expiredLink = restore === null ? <p role="status">{t("linkExpired")}</p> : null;
  if (lines.length === 0) {
    return (
      <>
        {expiredLink}
        <p className="text-lg">{t("empty")}</p>
      </>
    );
  }
  if (!priced || priced.key !== key) {
    return <p aria-live="polite">{t("loading")}</p>;
  }
  if ("error" in priced) {
    return <p role="alert">{t("error")}</p>;
  }

  const { totals } = priced;
  const problemFor = (skuId: string) => totals.problems.find((p) => p.skuId === skuId);
  const missing = totals.problems.filter((p) => !totals.lines.some((line) => line.skuId === p.skuId));

  return (
    <div className="flex flex-col gap-4">
      {expiredLink}
      {totals.sample && (
        <p className="w-fit rounded bg-accent px-2 py-0.5 text-xs font-bold text-white">{t("sampleTag")}</p>
      )}
      {totals.freeShipping && <FreeShippingBar progress={totals.freeShipping} />}

      <ul className="flex flex-col divide-y divide-foreground/10">
        {totals.lines.map((line) => (
          <li key={line.skuId} className="flex flex-col gap-2 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{line.item.productName[locale]}</p>
                <p className="text-sm opacity-80">
                  {line.item.packLabel} · {formatInr(line.item.unitPricePaise, locale)}
                </p>
              </div>
              <p className="font-medium">{formatInr(line.lineTotalPaise, locale)}</p>
            </div>
            <div className="flex items-center gap-2">
              <QuantityButton
                label={t("decrease")}
                onClick={() => setCartQuantity(line.skuId, line.quantity - 1)}
                text="−"
              />
              <span className="min-w-8 text-center" aria-label={t("quantity")}>
                {line.quantity}
              </span>
              <QuantityButton
                label={t("increase")}
                onClick={() => setCartQuantity(line.skuId, line.quantity + 1)}
                disabled={line.quantity >= Math.min(line.item.available, MAX_LINE_QUANTITY)}
                text="+"
              />
              <button
                type="button"
                className="ml-auto min-h-12 px-3 text-sm underline"
                onClick={() => removeFromCart(line.skuId)}
              >
                {t("remove")}
              </button>
            </div>
            <ProblemNote problem={problemFor(line.skuId)} />
          </li>
        ))}
        {missing.map((problem) => (
          <li key={problem.skuId} className="flex items-center justify-between gap-3 py-3">
            <ProblemNote problem={problem} />
            <button
              type="button"
              className="min-h-12 px-3 text-sm underline"
              onClick={() => removeFromCart(problem.skuId)}
            >
              {t("remove")}
            </button>
          </li>
        ))}
      </ul>

      {totals.lines.length > 0 && <OrderSummary totals={totals} />}

      {totals.canCheckout ? (
        <Link
          href="/checkout"
          className="flex min-h-12 items-center justify-center rounded-md bg-accent px-4 text-lg font-bold text-white"
        >
          {t("checkout")}
        </Link>
      ) : (
        <p role="status" className="text-sm">
          {t("fixProblems")}
        </p>
      )}
    </div>
  );
}

function QuantityButton(props: { label: string; text: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      onClick={props.onClick}
      disabled={props.disabled}
      className="flex size-12 items-center justify-center rounded-md border border-foreground/30 text-xl disabled:opacity-40"
    >
      {props.text}
    </button>
  );
}

function ProblemNote({ problem }: { problem: CartProblem | undefined }) {
  const t = useTranslations("Cart");
  if (!problem) return null;
  const text =
    problem.kind === "not_enough"
      ? t("notEnough", { count: problem.available })
      : problem.kind === "sold_out"
        ? t("soldOut")
        : problem.kind === "coming_soon"
          ? t("comingSoon")
          : t("unavailable");
  return (
    <p role="alert" className="text-sm font-medium text-accent">
      {text}
    </p>
  );
}
