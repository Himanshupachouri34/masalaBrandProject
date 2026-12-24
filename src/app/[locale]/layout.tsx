import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { WhatsAppButton } from "@/components/whatsapp/WhatsAppButton";
import { routing } from "@/i18n/routing";
import { FooterBusinessDetails } from "@/components/layout/footer-business-details";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSiteUrl } from "@/lib/env";
import { brandFont } from "@/styles/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  // Makes the language links (alternates) absolute, from SITE_URL.
  metadataBase: getSiteUrl(),
  title: "SAMPLE-Masala Co.",
  description: "Organic masalas from Hathras (local dummy build, sample data only).",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    <html lang={locale} className={`${brandFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <SiteHeader />
          {children}
          <SiteFooter>
            <Suspense fallback={null}>
              <FooterBusinessDetails />
            </Suspense>
          </SiteFooter>
          <Suspense fallback={null}>
            <WhatsAppButton />
          </Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
