import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";

export const metadata: Metadata = {
  title: "Sample WhatsApp message",
  robots: { index: false, follow: false },
};

/**
 * Where the WhatsApp button points while the stored number is a sample
 * (task 5.1): it shows the message the button would send, so the button
 * can be tested without messaging anyone. Not linked from anywhere else;
 * once the real number is in admin the button goes to wa.me instead.
 */
export default function SampleWhatsAppPage({
  params,
  searchParams,
}: PageProps<"/[locale]/sample-whatsapp">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("WhatsAppSample");

  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
      <p className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm" role="note">
        {t("note")}
      </p>
      <Suspense fallback={null}>
        <Message searchParams={searchParams} label={t("messageLabel")} empty={t("noMessage")} />
      </Suspense>
    </main>
  );
}

async function Message({
  searchParams,
  label,
  empty,
}: {
  searchParams: PageProps<"/[locale]/sample-whatsapp">["searchParams"];
  label: string;
  empty: string;
}) {
  const { text } = await searchParams;
  const message = typeof text === "string" ? text.trim() : "";
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{label}</h2>
      <p
        data-testid="sample-whatsapp-message"
        className="rounded-lg bg-[#dcf8c6] p-3 whitespace-pre-wrap break-words text-[#1b1b1b]"
      >
        {message || empty}
      </p>
    </section>
  );
}
