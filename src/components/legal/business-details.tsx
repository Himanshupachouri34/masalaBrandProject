import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SampleTag } from "@/components/ui/sample-tag";
import { cn } from "@/components/ui/cn";
import {
  emailHref,
  isSampleDetail,
  phoneHref,
  type BusinessDetailField,
  type BusinessDetails,
} from "@/lib/legal/business-details";
import { chatHref, whatsappDigits } from "@/lib/whatsapp";

/** The three groups of details, in the order they show. */
export const DETAIL_GROUPS = {
  contact: ["phone", "whatsapp", "email", "hours"],
  business: ["legalName", "registeredAddress", "dispatchAddress", "fssaiLicence"],
  grievance: [
    "grievanceOfficerName",
    "grievanceOfficerDesignation",
    "grievanceOfficerEmail",
    "grievanceOfficerPhone",
  ],
} as const satisfies Record<string, readonly BusinessDetailField[]>;

export type DetailGroup = keyof typeof DETAIL_GROUPS;

const linkClasses =
  "-mx-2 inline-flex min-h-tap items-center rounded-lg px-2 text-accent underline underline-offset-4 hover:text-accent-strong";

interface DetailListProps {
  group: DetailGroup;
  details: BusinessDetails;
  locale: string;
  className?: string;
}

/**
 * One group of business details as a list of label and value. Used in every
 * footer and on the contact page (task 4.2), so both always show the same
 * fields. A missing value shows "Not set yet" instead of disappearing.
 */
export function BusinessDetailList({ group, details, locale, className }: DetailListProps) {
  const t = useTranslations("BusinessDetails");
  const fields = DETAIL_GROUPS[group];
  const sample = fields.some((field) => isSampleDetail(details[field]));

  return (
    <div className={cn("flex flex-col gap-2", className)} data-testid={`business-details-${group}`}>
      {sample ? <SampleTag className="self-start" /> : null}
      <dl className="flex flex-col gap-2 text-sm">
        {fields.map((field) => (
          <div key={field} className="flex flex-col" data-field={field}>
            <dt className="text-muted">{t(`labels.${field}`)}</dt>
            <dd className="break-words whitespace-pre-line">
              <DetailValue field={field} value={details[field]} locale={locale} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function DetailValue({
  field,
  value,
  locale,
}: {
  field: BusinessDetailField;
  value: string | null;
  locale: string;
}): ReactNode {
  const t = useTranslations("BusinessDetails");
  if (!value) return <span className="text-muted italic">{t("notSet")}</span>;

  if (field === "phone" || field === "grievanceOfficerPhone") {
    const href = phoneHref(value);
    return href ? (
      <a className={linkClasses} href={href}>
        {value}
      </a>
    ) : (
      value
    );
  }

  if (field === "email" || field === "grievanceOfficerEmail") {
    const href = emailHref(value);
    return href ? (
      <a className={linkClasses} href={href}>
        {value}
      </a>
    ) : (
      value
    );
  }

  if (field === "whatsapp") {
    // Same link rule as the floating button (task 5.1): a sample number
    // opens the local sample page, never WhatsApp.
    const href = whatsappDigits(value) ? chatHref(value, "", locale) : null;
    return (
      <span className="flex flex-col">
        <span>{value}</span>
        {href ? (
          <a className={cn(linkClasses, "self-start")} href={href}>
            {t("whatsappLink")}
          </a>
        ) : null}
      </span>
    );
  }

  if (field === "fssaiLicence") {
    return (
      <span className="flex flex-wrap items-center gap-2">
        {/* The real FSSAI logo artwork goes here before launch. */}
        <span
          className="inline-flex h-10 items-center rounded-md border border-dashed border-border px-2 text-xs text-muted"
          data-testid="fssai-logo-placeholder"
        >
          {t("fssaiLogoPlaceholder")}
        </span>
        <span>{value}</span>
      </span>
    );
  }

  return value;
}
