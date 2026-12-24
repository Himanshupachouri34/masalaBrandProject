import type { ComponentProps, ReactNode } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatInr, type Paise } from "@/lib/money/gst";
import { SampleTag } from "@/components/ui/sample-tag";
import { cn } from "@/components/ui/cn";

export interface ProductCardProps {
  /** Product page link, without the language prefix, e.g. "/products/haldi". */
  href: ComponentProps<typeof Link>["href"];
  /** Name in the page's language, e.g. "Haldi". */
  name: string;
  /**
   * Name in the other language or the English common name, shown in
   * brackets: "Haldi (Turmeric)". Task 6.3 asks for both names on product pages.
   */
  altName?: string;
  /** Pack size label, e.g. "100 g". With priceFrom, the smallest pack. */
  packLabel: string;
  /** Selling price, GST included, in paise (14900 = ₹149.00). */
  price: Paise;
  /** True when the product has several packs and `price` is the lowest. Shows "From". */
  priceFrom?: boolean;
  /** Product photo. Without one, a plain placeholder with the first letter is shown. */
  image?: { src: string; alt: string };
  /** Marks the card with the Sample tag. True for everything in the dummy build. */
  isSample?: boolean;
  /**
   * Optional button under the price, such as Add to cart (task 2.x). It sits
   * above the card's link, so tapping it doesn't open the product page.
   */
  action?: ReactNode;
  className?: string;
}

/**
 * Product tile for lists and collections. The whole card opens the product
 * page; the name is the link (its tap area is stretched over the card), so
 * screen readers hear one link per product.
 *
 * Two cards per row fit a 360 px screen (grid-cols-2 gap-3). Long names wrap
 * to two lines and are then cut, so cards in a row stay the same height.
 */
export function ProductCard({
  href,
  name,
  altName,
  packLabel,
  price,
  priceFrom = false,
  image,
  isSample = false,
  action,
  className,
}: ProductCardProps) {
  const t = useTranslations("ProductCard");
  const locale = useLocale() as "en" | "hi";
  const priceText = formatInr(price, locale);

  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface",
        "focus-within:ring-3 focus-within:ring-accent",
        className,
      )}
    >
      <div className="relative aspect-square bg-surface-muted">
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(min-width: 768px) 240px, 50vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full items-center justify-center text-5xl font-bold text-turmeric"
          >
            {name.slice(0, 1)}
          </div>
        )}
        {isSample ? <SampleTag className="absolute left-2 top-2" /> : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 min-h-[3.2em] break-words text-base font-semibold">
          <Link
            href={href}
            className="no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {name}
            {altName ? <span className="font-normal text-muted"> ({altName})</span> : null}
          </Link>
        </h3>
        <p className="text-sm text-muted">{packLabel}</p>
        <p className="mt-auto pt-1">
          {priceFrom ? <span className="text-sm text-muted">{t("from")} </span> : null}
          <span className="text-lg font-bold">{priceText}</span>
        </p>
        <p className="text-xs text-muted">{t("taxNote")}</p>
        {action ? <div className="relative z-10 pt-2">{action}</div> : null}
      </div>
    </article>
  );
}
