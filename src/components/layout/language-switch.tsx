"use client";

import { Suspense, type ComponentProps } from "react";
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
 * The current path is only known at request time on dynamic pages (such as
 * /pay/[orderId]), so the path-aware link sits in <Suspense>. Its fallback is
 * the same button linking to the other language's home page: identical size,
 * so nothing moves when the real link streams in, and it still works if it
 * never does.
 *
 * Task 6.3 builds on this (remembering the choice, search-engine language tags).
 */
export function LanguageSwitch({ className }: { className?: string }) {
  return (
    <Suspense fallback={<LanguageSwitchLink href="/" className={className} />}>
      <CurrentPageLanguageSwitch className={className} />
    </Suspense>
  );
}

function CurrentPageLanguageSwitch({ className }: { className?: string }) {
  const pathname = usePathname();
  return <LanguageSwitchLink href={pathname} className={className} />;
}

function LanguageSwitchLink({
  href,
  className,
}: {
  href: ComponentProps<typeof Link>["href"];
  className?: string;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("LanguageSwitch");
  const target = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  return (
    <Link
      href={href}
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
