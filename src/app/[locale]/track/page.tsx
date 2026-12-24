import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { use } from "react";
import { TrackForm } from "@/components/tracking/TrackForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/track">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Tracking" });
  return { title: `${t("title")} | SAMPLE-Masala Co.` };
}

/**
 * Order tracking by order number and phone, no login (task 5.3).
 * Orders come from SAMPLE fixtures until F3's Order model is in.
 */
export default function TrackPage({ params }: PageProps<"/[locale]/track">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Tracking");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm" role="note">
        {t("sampleNote")}
      </p>
      <TrackForm />
    </main>
  );
}
