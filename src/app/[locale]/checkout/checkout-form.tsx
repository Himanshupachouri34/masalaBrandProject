"use client";

import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { readMarketingOptIn } from "@/lib/consent/marketing";
import type { CartTotals } from "@/lib/cart/pricing";
import { useCartLines } from "@/lib/cart/use-cart";
import type { GuestField, PincodeAnswer } from "@/lib/checkout/guest";
import { Link } from "@/i18n/navigation";
import { formatInr } from "@/lib/money/gst";
import { priceCartAction } from "../cart/actions";
import { OrderSummary } from "../cart/order-summary";
import { checkPincodeAction, startCheckoutAction } from "./actions";

type FieldSpec = {
  name: GuestField;
  autoComplete: string;
  type?: string;
  inputMode?: "numeric" | "tel" | "email" | "text";
  optional?: boolean;
};

// Pincode first, so an area we can't deliver to is told before anything else is typed.
const FIELDS: FieldSpec[] = [
  { name: "pincode", autoComplete: "postal-code", inputMode: "numeric" },
  { name: "name", autoComplete: "name" },
  { name: "phone", autoComplete: "tel-national", type: "tel", inputMode: "tel" },
  { name: "email", autoComplete: "email", type: "email", inputMode: "email" },
  { name: "addressLine1", autoComplete: "address-line1" },
  { name: "addressLine2", autoComplete: "address-line2", optional: true },
  { name: "city", autoComplete: "address-level2" },
  { name: "state", autoComplete: "address-level1" },
];

type Notice =
  | "total_changed"
  | "unserviceable"
  | "cannot_checkout"
  | "out_of_stock"
  | "payment_not_ready"
  | "error"
  | null;

/** `privacyNotice`: the 4.3 notice, rendered on the server and placed above Pay. */
export function CheckoutForm({ privacyNotice }: { privacyNotice?: ReactNode }) {
  const t = useTranslations("Checkout");
  const locale = useLocale() === "hi" ? "hi" : "en";
  const lines = useCartLines();
  const key = JSON.stringify(lines);

  const [totals, setTotals] = useState<{ key: string; totals: CartTotals } | null>(null);
  const [values, setValues] = useState<Record<GuestField, string>>(
    () => Object.fromEntries(FIELDS.map((f) => [f.name, ""])) as Record<GuestField, string>,
  );
  const [pincode, setPincode] = useState<{ code: string; answer: PincodeAnswer } | null>(null);
  const [badFields, setBadFields] = useState<GuestField[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    priceCartAction(JSON.parse(key)).then((fresh) => !cancelled && setTotals({ key, totals: fresh }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  function onChange(name: GuestField, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setBadFields((prev) => prev.filter((f) => f !== name));
    if (name === "pincode") {
      const code = value.trim();
      if (/^\d{6}$/.test(code)) {
        checkPincodeAction(code).then((answer) => setPincode({ code, answer }));
      } else {
        setPincode(null);
      }
    }
  }

  const current = totals?.key === key ? totals.totals : null;
  const pincodeAnswer = pincode?.code === values.pincode.trim() ? pincode.answer : null;
  const canPay = Boolean(current?.canCheckout) && pincodeAnswer?.status === "ok" && !paying;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!current || !canPay) return;
    // Ticked only if the shopper ticked it themselves (4.3); never pre-ticked.
    const marketingOptIn = readMarketingOptIn(new FormData(event.currentTarget as HTMLFormElement));
    setPaying(true);
    setNotice(null);
    try {
      const result = await startCheckoutAction({
        lines,
        details: values,
        shownTotalPaise: current.totalPaise,
        locale,
        marketingOptIn,
      });
      switch (result.status) {
        case "fix_fields":
          setBadFields(result.fields);
          break;
        case "total_changed":
          setTotals({ key, totals: result.totals });
          setNotice("total_changed");
          break;
        case "redirect":
          window.location.assign(result.url);
          return;
        default:
          setNotice(result.status);
      }
    } catch {
      setNotice("error");
    }
    setPaying(false);
  }

  if (lines.length === 0) {
    return (
      <p>
        {t("emptyCart")}{" "}
        <Link href="/cart" className="underline">
          {t("backToCart")}
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {FIELDS.map((field) => (
        <div key={field.name} className="flex flex-col gap-1">
          <label htmlFor={`checkout-${field.name}`} className="font-medium">
            {t(`fields.${field.name}`)}
            {field.optional && <span className="font-normal opacity-70"> {t("optional")}</span>}
          </label>
          <input
            id={`checkout-${field.name}`}
            name={field.name}
            type={field.type ?? "text"}
            inputMode={field.inputMode}
            autoComplete={field.autoComplete}
            required={!field.optional}
            value={values[field.name]}
            onChange={(e) => onChange(field.name, e.target.value)}
            aria-invalid={badFields.includes(field.name)}
            aria-describedby={badFields.includes(field.name) ? `checkout-${field.name}-error` : undefined}
            className="min-h-12 rounded-md border border-foreground/30 px-3 text-base aria-invalid:border-accent"
          />
          {badFields.includes(field.name) && (
            <p id={`checkout-${field.name}-error`} className="text-sm text-accent">
              {t(`errors.${field.name}`)}
            </p>
          )}
          {field.name === "pincode" && pincodeAnswer && <PincodeNote answer={pincodeAnswer} />}
        </div>
      ))}

      {current && current.lines.length > 0 && <OrderSummary totals={current} />}

      {privacyNotice}

      {notice && (
        <p role="alert" className="font-medium text-accent">
          {notice === "total_changed" && current
            ? t("notices.total_changed", { total: formatInr(current.totalPaise, locale) })
            : t(`notices.${notice}`)}
        </p>
      )}

      <button
        type="submit"
        disabled={!canPay}
        className="min-h-12 rounded-md bg-accent px-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {current ? t("pay", { total: formatInr(current.totalPaise, locale) }) : t("loading")}
      </button>
      {current && !current.canCheckout && (
        <Link href="/cart" className="underline">
          {t("backToCart")}
        </Link>
      )}
    </form>
  );
}

function PincodeNote({ answer }: { answer: PincodeAnswer }) {
  const t = useTranslations("Checkout");
  const locale = useLocale() === "hi" ? "hi-IN" : "en-IN";
  if (answer.status === "invalid") return <p className="text-sm text-accent">{t("errors.pincode")}</p>;
  if (answer.status === "unserviceable") {
    return (
      <p role="alert" className="text-sm font-medium text-accent">
        {t("unserviceable")}
      </p>
    );
  }
  const format = (iso: string) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  return (
    <p role="status" className="text-sm">
      {t("deliveryRange", { from: format(answer.window.earliest), to: format(answer.window.latest) })}
    </p>
  );
}
