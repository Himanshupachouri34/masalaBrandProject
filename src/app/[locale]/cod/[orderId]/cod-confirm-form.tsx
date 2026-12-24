"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { type CodConfirmResult, confirmCodAction, resendCodCodeAction } from "./actions";

export function CodConfirmForm({ orderId }: { orderId: string }) {
  const t = useTranslations("Cod");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CodConfirmResult | null>(null);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setResult(await confirmCodAction({ orderId, code }));
    setBusy(false);
  }

  if (result?.status === "confirmed" || result?.status === "already_confirmed") {
    return (
      <p role="status" className="text-lg font-medium">
        {t("confirmed")}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label htmlFor="cod-code" className="font-medium">
        {t("codeLabel")}
      </label>
      <input
        id="cod-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        className="min-h-12 rounded-md border border-foreground/30 px-3 text-lg tracking-widest"
      />
      {result?.status === "wrong_code" && (
        <p role="alert" className="text-sm text-accent">
          {t("wrongCode", { count: result.triesLeft })}
        </p>
      )}
      {result?.status === "too_many_attempts" && (
        <p role="alert" className="text-sm text-accent">
          {t("locked")}
        </p>
      )}
      {result?.status === "not_found" && <p role="alert">{t("notFound")}</p>}
      <button
        type="submit"
        disabled={busy || code.length !== 6 || result?.status === "too_many_attempts"}
        className="min-h-12 rounded-md bg-accent px-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {t("confirm")}
      </button>
      <button
        type="button"
        className="min-h-12 text-sm underline"
        onClick={async () => setResent((await resendCodCodeAction(orderId)).sent)}
      >
        {resent ? t("resent") : t("resend")}
      </button>
    </form>
  );
}
