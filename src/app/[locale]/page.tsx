import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { languageAlternates } from "@/i18n/alternates";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: languageAlternates(locale, "/") };
}

export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Home");

  return (
    <main id="main" className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
      <p className="text-lg">{t("tagline")}</p>
      <p className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm" role="note">
        {t("dummyNotice")}
      </p>
    </main>
  );
}
