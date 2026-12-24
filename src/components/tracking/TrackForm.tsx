"use client";

import { useActionState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { lookUpOrder, type TrackFormState } from "@/app/[locale]/track/actions";
import type { TrackingView } from "@/lib/tracking/types";

const initialState: TrackFormState = { result: null, orderNumber: "" };

/**
 * Order tracking form and result (task 5.3). Works without JavaScript too:
 * the form posts to a server action.
 */
export function TrackForm() {
  const t = useTranslations("Tracking");
  const [state, action, pending] = useActionState(lookUpOrder, initialState);
  const result = state.result;

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-4" noValidate>
        <label className="flex flex-col gap-1">
          <span className="font-medium">{t("orderNumber")}</span>
          <input
            name="orderNumber"
            required
            autoComplete="off"
            autoCapitalize="characters"
            defaultValue={state.orderNumber}
            placeholder={t("orderNumberHint")}
            className="min-h-12 rounded-md border border-foreground/30 bg-white px-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">{t("phone")}</span>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            placeholder={t("phoneHint")}
            className="min-h-12 rounded-md border border-foreground/30 bg-white px-3 text-base"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-md bg-accent px-4 text-base font-semibold text-white disabled:opacity-60"
        >
          {pending ? t("checking") : t("submit")}
        </button>
      </form>

      <div aria-live="polite">
        {result?.kind === "found" ? <Result view={result.view} /> : null}
        {result?.kind === "not_found" ? <Notice>{t("notFound")}</Notice> : null}
        {result?.kind === "invalid" ? <Notice>{t("invalid")}</Notice> : null}
        {result?.kind === "too_many" ? (
          <Notice>{t("tooMany", { minutes: result.retryAfterMinutes })}</Notice>
        ) : null}
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-accent/40 bg-accent/10 p-3">
      {children}
    </p>
  );
}

function Result({ view }: { view: TrackingView }) {
  const t = useTranslations("Tracking");
  const format = useFormatter();

  return (
    <section className="flex flex-col gap-4" data-testid="tracking-result">
      <h2 className="text-xl font-semibold">
        {t("statusHeading", { orderNumber: view.orderNumber })}{" "}
        <span data-testid="tracking-stage">{t(`stage.${view.stage}`)}</span>
      </h2>
      <ol className="flex flex-col gap-3">
        {view.steps.map((step) => (
          <li
            key={step.stage}
            aria-current={step.current ? "step" : undefined}
            className={`flex items-start gap-3 ${step.done ? "" : "opacity-50"}`}
          >
            <span
              aria-hidden="true"
              className={`mt-1 size-4 shrink-0 rounded-full border-2 ${
                step.done ? "border-accent bg-accent" : "border-foreground/40"
              }`}
            />
            <span className="flex flex-col">
              <span className={step.current ? "font-semibold" : ""}>{t(`stage.${step.stage}`)}</span>
              {step.done && step.at ? (
                <span className="text-sm opacity-75">
                  {format.dateTime(new Date(step.at), {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      {view.trackingUrl && view.awb ? (
        <p>
          {t("courier", { courier: view.courierName ?? "", awb: view.awb })}{" "}
          <a
            href={view.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center font-medium text-accent underline"
          >
            {t("courierLink")}
          </a>
        </p>
      ) : null}
    </section>
  );
}
