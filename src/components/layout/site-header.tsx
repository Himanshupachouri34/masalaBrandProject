import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/container";
import { LogoMark } from "@/components/ui/logo";
import { LanguageSwitch } from "./language-switch";
import { SiteMenu } from "./site-menu";

export interface SiteHeaderProps {
  /**
   * Extra controls on the right, before the language switch, such as the
   * cart link (task 2.x). Keep each one 48 px (min-h-tap min-w-tap). At
   * 360 px there is room for one more icon button beside the menu; the
   * brand name shortens with an ellipsis to make space.
   */
  actions?: ReactNode;
}

/**
 * Sticky top bar on every shop page: logo and brand name (links home),
 * optional actions, the language switch and the menu button. 64 px tall.
 */
export function SiteHeader({ actions }: SiteHeaderProps) {
  const t = useTranslations("Header");
  const brand = useTranslations("Brand");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:inline-flex focus:min-h-tap focus:items-center focus:rounded-xl focus:bg-accent focus:px-4 focus:text-white"
      >
        {t("skipToContent")}
      </a>
      <Container className="flex h-header items-center gap-2">
        <Link
          href="/"
          className="flex min-h-tap min-w-0 flex-1 items-center gap-2 rounded-xl no-underline"
          aria-label={t("homeLabel", { brand: brand("name") })}
        >
          <LogoMark />
          <span className="truncate text-base font-bold sm:text-lg">{brand("name")}</span>
        </Link>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        <LanguageSwitch />
        <SiteMenu />
      </Container>
    </header>
  );
}
