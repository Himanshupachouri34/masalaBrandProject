import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

/**
 * The batch-number box (task 3.4). A plain GET form, so it works on any
 * phone without JavaScript: it goes to /<locale>/batch?code=..., which opens
 * the batch page.
 */
export async function BatchLookupForm({ locale, defaultCode }: { locale: Locale; defaultCode?: string }) {
  const t = await getTranslations({ locale, namespace: "LabReports" });
  return (
    <form action={`/${locale}/batch`} method="get" role="search" className="flex flex-col gap-2">
      <label htmlFor="batch-code" className="font-medium">
        {t("lookupLabel")}
      </label>
      <span id="batch-code-hint" className="text-sm opacity-75">
        {t("lookupHint")}
      </span>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="batch-code"
          name="code"
          defaultValue={defaultCode}
          aria-describedby="batch-code-hint"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          required
          className="min-h-12 flex-1 rounded-md border border-foreground/30 bg-white px-3 py-3 text-base uppercase"
        />
        <button
          type="submit"
          className="min-h-12 rounded-md bg-accent px-4 py-3 font-semibold text-white"
        >
          {t("lookupButton")}
        </button>
      </div>
    </form>
  );
}
