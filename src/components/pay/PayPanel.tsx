"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { MockCheckout } from "./MockCheckout";
import { openRazorpayCheckout } from "./razorpayCheckout";

interface StartedPayment {
  provider: "mock" | "razorpay";
  providerOrderId: string;
  amountPaise: number;
  currency: "INR";
  reference: string;
  keyId: string | null;
}

interface Props {
  orderId: string;
  amountLabel: string;
  reference: string;
  provider: "mock" | "razorpay";
}

type Stage = "idle" | "starting" | "mock" | "gateway" | "confirming";

const primaryButton =
  "min-h-12 w-full rounded-md bg-accent px-6 text-lg font-semibold text-white disabled:opacity-60";

/** The pay button and what follows it (Razorpay Checkout, or the mock panel). */
export function PayPanel({ orderId, amountLabel, reference, provider }: Props) {
  const t = useTranslations("Pay");
  const router = useRouter();
  const locale = useLocale();
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState<StartedPayment | null>(null);
  const confirmed = useRef(false);

  async function confirm(
    payment: StartedPayment,
    extra: { razorpayPaymentId?: string; razorpaySignature?: string } = {},
  ) {
    if (confirmed.current) return; // Checkout can fire more than one callback
    confirmed.current = true;
    setStage("confirming");
    // Whatever the server answers, the result page reads the recorded status.
    await fetch("/api/payments/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        providerOrderId: payment.providerOrderId,
        locale,
        ...extra,
      }),
    }).catch(() => undefined);
    router.push(`/pay/${orderId}/result`);
  }

  async function start() {
    setError(null);
    setStage("starting");
    confirmed.current = false;
    const response = await fetch("/api/payments/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }).catch(() => null);
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as { error?: string } | null;
      setStage("idle");
      setError(body?.error === "sold_out" ? t("soldOut") : t("startError"));
      return;
    }
    const payment = (await response.json()) as StartedPayment;
    setStarted(payment);

    if (payment.provider === "mock") {
      setStage("mock");
      return;
    }

    setStage("gateway");
    try {
      await openRazorpayCheckout({
        keyId: payment.keyId ?? "",
        providerOrderId: payment.providerOrderId,
        amountPaise: payment.amountPaise,
        description: reference,
        onSuccess: (ids) => confirm(payment, ids),
        onEnd: () => confirm(payment),
      });
    } catch {
      setStage("idle");
      setError(t("scriptError"));
    }
  }

  return (
    <div className="flex flex-col gap-3" data-provider={provider}>
      {stage === "mock" && started ? (
        <MockCheckout
          providerOrderId={started.providerOrderId}
          onDone={() => confirm(started)}
        />
      ) : (
        <>
          <button
            type="button"
            className={primaryButton}
            onClick={start}
            disabled={stage !== "idle"}
          >
            {stage === "idle" ? t("payButton", { amount: amountLabel }) : null}
            {stage === "starting" || stage === "gateway" ? t("starting") : null}
            {stage === "confirming" ? t("confirming") : null}
          </button>
          <p className="text-sm text-foreground/80">{t("methodsHint")}</p>
        </>
      )}
      {stage === "confirming" && started?.provider === "mock" ? (
        <p role="status">{t("confirming")}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
