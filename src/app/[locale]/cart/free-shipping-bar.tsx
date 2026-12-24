"use client";

import { useLocale, useTranslations } from "next-intl";
import type { FreeShippingProgress } from "@/lib/cart/pricing";
import { formatInr } from "@/lib/money/gst";

export function FreeShippingBar({ progress }: { progress: FreeShippingProgress }) {
  const t = useTranslations("Cart");
  const locale = useLocale() === "hi" ? "hi" : "en";
  const label = progress.reached
    ? t("freeShippingReached")
    : t("freeShippingRemaining", { amount: formatInr(progress.remainingPaise, locale) });

  return (
    <div className="rounded-md border border-accent/30 p-3" data-testid="free-shipping-bar">
      <p className="text-sm font-medium" id="free-shipping-label">
        {label}
      </p>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-accent/15"
        role="progressbar"
        aria-labelledby="free-shipping-label"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  );
}
