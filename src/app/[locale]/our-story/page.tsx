import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { SampleTag } from "@/components/ui/sample-tag";

export async function generateMetadata({ params }: PageProps<"/[locale]/our-story">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "OurStory" });
  return {
    title: `${t("title")} | SAMPLE-Masala Co.`,
    // Placeholder until the catalogue (F3) or the real story (8.1): keep out of search results.
    robots: { index: false, follow: true },
  };
}

/** Our story: a placeholder (task 1.4) until the real page in task 8.1. */
export default async function OurStoryPage({ params }: PageProps<"/[locale]/our-story">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("OurStory");

  return (
    <main id="main" className="flex-1 py-6">
      <Container className="flex flex-col gap-4">
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold sm:text-3xl">
          {t("title")} <SampleTag />
        </h1>
        <p>{t("body")}</p>
        <p className="text-sm text-muted">{t("placeholderNote")}</p>
      </Container>
    </main>
  );
}
