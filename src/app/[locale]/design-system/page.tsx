import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { FooterLink, FooterSection } from "@/components/layout/site-footer";
import { ProductCard } from "@/components/product/product-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SampleTag } from "@/components/ui/sample-tag";
import { SAMPLE_PREVIEW_PRODUCTS } from "./preview-data";

// A page for the team, not for customers: keep it out of search engines.
export const metadata: Metadata = {
  title: "Design system | SAMPLE-Masala Co.",
  robots: { index: false, follow: false },
};

const COLOURS = [
  { name: "background", className: "bg-background" },
  { name: "surface", className: "bg-surface" },
  { name: "surface-muted", className: "bg-surface-muted" },
  { name: "border", className: "bg-border" },
  { name: "foreground", className: "bg-foreground" },
  { name: "muted", className: "bg-muted" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-strong", className: "bg-accent-strong" },
  { name: "accent-soft", className: "bg-accent-soft" },
  { name: "turmeric", className: "bg-turmeric" },
  { name: "leaf", className: "bg-leaf" },
  { name: "danger", className: "bg-danger" },
] as const;

/**
 * Living preview of the F2 components, in both languages:
 * /en/design-system and /hi/design-system. The Playwright tests in
 * tests/e2e/design-system.spec.ts check this page at 360 px.
 */
export default function DesignSystemPage({ params }: PageProps<"/[locale]/design-system">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("DesignSystem");
  const products = SAMPLE_PREVIEW_PRODUCTS[locale === "hi" ? "hi" : "en"];

  return (
    <main id="main" className="flex-1 py-8">
      <Container className="flex flex-col gap-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
          <p className="text-muted">{t("intro")}</p>
        </header>

        <section className="flex flex-col gap-3" aria-labelledby="ds-colours">
          <h2 id="ds-colours" className="text-xl font-bold">
            {t("colours")}
          </h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {COLOURS.map((colour) => (
              <li key={colour.name} className="flex flex-col gap-1 text-xs">
                <span className={`h-12 rounded-lg border border-border ${colour.className}`} />
                <code>{colour.name}</code>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="ds-type">
          <h2 id="ds-type" className="text-xl font-bold">
            {t("type")}
          </h2>
          <p className="text-2xl font-bold">{t("headingSample")}</p>
          <p className="text-lg font-semibold">{t("headingSample")}</p>
          <p>{t("bodySample")}</p>
          <p className="text-sm text-muted">{t("bodySample")}</p>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="ds-buttons">
          <h2 id="ds-buttons" className="text-xl font-bold">
            {t("buttons")}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button>{t("primary")}</Button>
            <Button variant="secondary">{t("secondary")}</Button>
            <Button variant="ghost">{t("ghost")}</Button>
            <Button disabled>{t("disabled")}</Button>
          </div>
          <Button size="lg">{t("large")}</Button>
          <ButtonLink href="/" size="lg" fullWidth>
            {t("fullWidth")}
          </ButtonLink>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="ds-cards">
          <h2 id="ds-cards" className="flex items-center gap-2 text-xl font-bold">
            {t("cards")} <SampleTag />
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {products.map((product, index) => (
              <li key={product.name} className="flex">
                <ProductCard
                  {...product}
                  className="w-full"
                  href="/design-system"
                  isSample
                  action={
                    index === 0 ? (
                      <Button variant="secondary" fullWidth>
                        {t("primary")}
                      </Button>
                    ) : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="ds-footer">
          <h2 id="ds-footer" className="text-xl font-bold">
            {t("footer")}
          </h2>
          <div className="grid grid-cols-1 gap-6 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2">
            <FooterSection title={t("policies")}>
              <ul>
                <li>
                  <FooterLink href="/design-system">{t("privacy")}</FooterLink>
                </li>
                <li>
                  <FooterLink href="/design-system">{t("shipping")}</FooterLink>
                </li>
              </ul>
            </FooterSection>
            <FooterSection title={t("contact")}>
              <ul>
                <li>
                  <FooterLink href="/design-system">{t("help")}</FooterLink>
                </li>
              </ul>
            </FooterSection>
          </div>
        </section>
      </Container>
    </main>
  );
}
