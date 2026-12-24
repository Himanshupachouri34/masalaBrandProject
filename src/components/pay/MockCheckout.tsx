"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

/** Same order as Razorpay Checkout in this app: UPI first. */
const METHODS = ["upi_intent", "upi_qr", "card", "netbanking"] as const;
type Method = (typeof METHODS)[number];

interface Props {
  providerOrderId: string;
  /** Called once the tester's choice is recorded with the mock gateway. */
  onDone: () => void;
}

const button = "min-h-12 w-full rounded-md px-4 font-semibold disabled:opacity-60";

/**
 * Stand-in for the gateway's own checkout when PAYMENT_PROVIDER is "mock".
 * The tester picks a method and an outcome; the mock gateway records it and
 * the server then reads it back, exactly like the Razorpay flow.
 */
export function MockCheckout({ providerOrderId, onDone }: Props) {
  const t = useTranslations("Pay.mock");
  const [method, setMethod] = useState<Method>("upi_intent");
  const [busy, setBusy] = useState(false);

  async function finish(outcome: "success" | "failure") {
    setBusy(true);
    await fetch("/api/payments/mock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerOrderId, method, outcome }),
    }).catch(() => undefined);
    onDone();
  }

  return (
    <section
      aria-labelledby="mock-checkout-title"
      className="flex flex-col gap-4 rounded-md border-2 border-dashed border-accent/60 p-4"
      data-testid="mock-checkout"
    >
      <div>
        <h2 id="mock-checkout-title" className="text-lg font-bold">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm">{t("notice")}</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{t("methodLegend")}</legend>
        {METHODS.map((m) => (
          <label
            key={m}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-foreground/20 px-3 has-checked:border-accent has-checked:bg-accent/10"
          >
            <input
              type="radio"
              name="mock-method"
              value={m}
              checked={method === m}
              onChange={() => setMethod(m)}
              className="size-5 accent-accent"
            />
            {t(m)}
          </label>
        ))}
      </fieldset>

      {method === "upi_qr" ? (
        <div
          className="mx-auto flex size-40 items-center justify-center bg-[repeating-conic-gradient(var(--foreground)_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-2"
          aria-label={t("qrPlaceholder")}
          role="img"
        >
          <span className="bg-background px-2 py-1 text-center text-xs font-medium">
            {t("qrPlaceholder")}
          </span>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          className={`${button} bg-accent text-white`}
          disabled={busy}
          onClick={() => finish("success")}
        >
          {t("succeed")}
        </button>
        <button
          type="button"
          className={`${button} border border-foreground/30`}
          disabled={busy}
          onClick={() => finish("failure")}
        >
          {t("fail")}
        </button>
      </div>
    </section>
  );
}
