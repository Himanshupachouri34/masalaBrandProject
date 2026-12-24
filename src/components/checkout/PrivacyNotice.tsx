import { useTranslations } from "next-intl";
import { useId } from "react";
import { Link } from "@/i18n/navigation";
import { MARKETING_OPT_IN_FIELD, MARKETING_OPT_IN_VALUE } from "@/lib/consent/marketing";
import { emailHref } from "@/lib/legal/business-details";
import { PRIVACY_PATH } from "@/lib/legal/paths";
import type { PrivacyContact } from "@/lib/legal/privacy-contact";

type Props = {
  /** Load with getPrivacyContact() on the server and pass it in. */
  contact: PrivacyContact;
};

/**
 * Privacy notice for the checkout form (task 4.3).
 *
 * Place it inside the checkout <form> (task 2.4), above the pay button.
 * It adds one optional field, `marketingOptIn`, which is never ticked by
 * default; read it on the server with readMarketingOptIn().
 *
 * The wording is a DRAFT for the dummy build and needs legal review before
 * launch. It comes from messages/en.json and messages/hi.json.
 */
export function PrivacyNotice({ contact }: Props) {
  const t = useTranslations("PrivacyNotice");
  const headingId = useId();
  const hintId = useId();
  // A sample address is shown as text, never as a mailto: link.
  const mailHref = emailHref(contact.email);

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-md border border-foreground/20 p-4 text-sm"
    >
      <p className="w-fit rounded bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
        {t("draftLabel")}
      </p>
      <h2 id={headingId} className="text-base font-semibold">
        {t("heading")}
      </h2>
      <p>
        {t.rich("body", {
          link: (chunks) => (
            <Link href={PRIVACY_PATH} className="font-medium text-accent underline">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <p>
        {t.rich("contact", {
          name: contact.name,
          email: contact.email,
          mail: (chunks) =>
            mailHref ? (
              <a href={mailHref} className="break-all text-accent underline">
                {chunks}
              </a>
            ) : (
              <span className="break-all">{chunks}</span>
            ),
        })}
      </p>
      <label className="flex cursor-pointer items-start gap-3 py-1">
        <input
          type="checkbox"
          name={MARKETING_OPT_IN_FIELD}
          value={MARKETING_OPT_IN_VALUE}
          defaultChecked={false}
          aria-describedby={hintId}
          className="mt-0.5 size-5 shrink-0 accent-accent"
        />
        <span>{t("marketingLabel")}</span>
      </label>
      <p id={hintId} className="text-xs opacity-80">
        {t("marketingHint")}
      </p>
    </section>
  );
}
