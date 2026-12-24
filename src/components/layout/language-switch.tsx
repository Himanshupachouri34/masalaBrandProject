"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/components/ui/cn";

/** Each language's name, written in that language. */
const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  hi: "हिंदी",
};

/**
 * One tap switches the page to the other language, keeping the same page.
 * The button shows the language you'd switch TO, written in that language,
 * so someone who can't read the current one can still find theirs.
 *
 * Task 6.3 builds on this (remembering the choice, search-engine language tags).
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const t = useTranslations("LanguageSwitch");
  const target = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  return (
    <Link
      href={pathname}
      locale={target}
      hrefLang={target}
      aria-label={t("label", { language: LANGUAGE_NAMES[target] })}
      className={cn(
        "inline-flex min-h-tap min-w-tap shrink-0 items-center justify-center rounded-xl",
        "border-2 border-border bg-surface px-3 text-base font-semibold text-foreground",
        "hover:border-accent hover:text-accent",
        className,
      )}
    >
      <span lang={target}>{LANGUAGE_NAMES[target]}</span>
    </Link>
  );
}
