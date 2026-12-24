"use client";

import type { MouseEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { track } from "@/lib/analytics/client";
import { eventPagePath } from "@/lib/analytics/events";
import { chatHref, isSampleNumber, pageNameFromTitle } from "@/lib/whatsapp";

interface Props {
  number: string;
  brandName: string;
}

/**
 * The link itself. It works without JavaScript (generic message), and on
 * tap it fills in the current page's name and address, read from the
 * page's <title> and URL, so support knows which product the customer
 * is asking about.
 *
 * While the number is a sample, the button opens a local page showing the
 * message instead of WhatsApp, so testing never messages a real person.
 */
export function WhatsAppLink({ number, brandName }: Props) {
  const t = useTranslations("WhatsApp");
  const locale = useLocale();
  const sample = isSampleNumber(number);

  const genericHref = chatHref(number, t("messageGeneric"), locale) ?? undefined;

  function fillInPage(event: MouseEvent<HTMLAnchorElement>) {
    const page = pageNameFromTitle(document.title, brandName);
    const message = page
      ? t("messageAboutPage", { page, url: window.location.href })
      : t("messageGeneric");
    const href = chatHref(number, message, locale);
    if (href) event.currentTarget.href = href;
    // Task 10.1: one event per tap, with the page's path only.
    track("whatsapp_clicked", { pagePath: eventPagePath(window.location.pathname) });
  }

  if (!genericHref) return null;

  return (
    <a
      href={genericHref}
      onClick={fillInPage}
      {...(sample ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      aria-label={sample ? t("ariaLabelSample") : t("ariaLabel")}
      data-testid="whatsapp-button"
      data-sample={sample ? "true" : undefined}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1f7a3f] px-4 text-base font-semibold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f7a3f] print:hidden"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor">
        <path d="M12 3C6.98 3 3 6.73 3 11.33c0 2.4 1.1 4.56 2.86 6.08L5 21l3.9-1.86c.97.29 2.01.45 3.1.45 5.02 0 9-3.73 9-8.26S17.02 3 12 3Zm-4 9.5a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm4 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm4 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
      </svg>
      <span>{t("label")}</span>
      {sample ? (
        <span className="rounded bg-white/90 px-1.5 py-0.5 text-xs font-bold text-[#1f7a3f]">
          {t("sampleTag")}
        </span>
      ) : null}
    </a>
  );
}
