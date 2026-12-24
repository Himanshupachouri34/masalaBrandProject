import { useTranslations } from "next-intl";
import { cn } from "./cn";

/**
 * The visible "Sample" tag. The Tech Lead's plan says every page that shows
 * a sample value carries one, so nothing fake can be mistaken for real.
 * Put it next to the sample value (a price, a product, contact details).
 */
export function SampleTag({ className }: { className?: string }) {
  const t = useTranslations("Common");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-sample-bg px-2.5 py-0.5 text-xs font-semibold text-sample-fg",
        className,
      )}
    >
      {t("sample")}
    </span>
  );
}
