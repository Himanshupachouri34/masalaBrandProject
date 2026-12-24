import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { SampleText } from "@/components/sample/SampleText";
import { LabelDetails } from "@/components/product/LabelDetails";
import { PackPicker, type PickerPack } from "@/components/product/PackPicker";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Badge } from "@/lib/catalog/claims";
import { missingLabelFields } from "@/lib/catalog/label-rules";
import { getPublishedProduct, type ShopProduct } from "@/lib/catalog/shop";
import { pricePer100g, savingAgainstMrp } from "@/lib/catalog/pricing";
import { isSampleValue, withoutSamplePrefix } from "@/lib/sample";

// Product page template (task 1.1). Everything shown comes from the
// database; nothing here hard-codes a price.

export async function generateMetadata({ params }: PageProps<"/[locale]/products/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) return {};
  const name = locale === "hi" ? product.nameHi : product.nameEn;
  return {
    title: `${withoutSamplePrefix(name)} | SAMPLE-Masala Co.`,
    description: withoutSamplePrefix(locale === "hi" ? product.shortDescriptionHi : product.shortDescriptionEn),
  };
}

export default function ProductPage({ params }: PageProps<"/[locale]/products/[slug]">) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-screen-md flex-1 flex-col gap-6 px-4 py-6">
      <Suspense fallback={<ProductFallback />}>
        {params.then(({ locale, slug }) => (
          <ProductView locale={locale as Locale} slug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

function ProductFallback() {
  return <p aria-busy="true">…</p>;
}

async function ProductView({ locale, slug }: { locale: Locale; slug: string }) {
  setRequestLocale(locale);
  const [product, t, tSample] = await Promise.all([
    getPublishedProduct(slug),
    getTranslations({ locale, namespace: "Product" }),
    getTranslations({ locale, namespace: "Common" }),
  ]);
  // Never show a product whose label details are incomplete (task 1.2), or
  // whose text makes a claim with no valid certificate behind it (1.3).
  if (!product || product.hasUnbackedClaim || missingLabelFields(product, product.packSizes.length).length > 0) {
    notFound();
  }

  const hi = locale === "hi";
  const name = hi ? product.nameHi : product.nameEn;
  const otherName = hi ? product.nameEn : product.nameHi;
  const description = hi ? product.shortDescriptionHi : product.shortDescriptionEn;
  const howToUse = hi ? product.howToUseHi : product.howToUseEn;
  const sourcing = hi ? product.sourcingLineHi : product.sourcingLineEn;

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold sm:text-3xl">
          <SampleText value={name} />
        </h1>
        {/* Both names, such as "हल्दी (Haldi)", as the plan asks (6.3). */}
        <p className="text-base" lang={hi ? "en" : "hi"}>
          {withoutSamplePrefix(otherName)}
        </p>
        <Badges badges={product.badges} labels={{ VEG: t("badgeVeg"), ORGANIC_CERTIFIED: t("badgeOrganic"), GI_HATHRAS_HING: t("badgeGi") }} />
        {description ? (
          <p className="mt-2">
            <SampleText value={description} />
          </p>
        ) : null}
      </header>

      <PackPicker
        packs={toPickerPacks(product)}
        locale={locale}
        isSample={isSampleValue(product.nameEn)}
        labels={{
          packSize: t("packSize"),
          grams: t("grams", { grams: "{grams}" }),
          mrp: t("mrp", { amount: "{amount}" }),
          inclTaxes: t("inclTaxes"),
          per100g: t("per100g", { amount: "{amount}" }),
          save: t("save", { amount: "{amount}" }),
          addToCart: t("addToCart"),
          soldOut: t("soldOut"),
          sampleTag: tSample("sample"),
        }}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t("labelPhoto")}</h2>
        {product.labelPhotoUrl ? (
          <Image
            src={product.labelPhotoUrl}
            alt={t("labelPhotoAlt", { name: withoutSamplePrefix(name) })}
            width={600}
            height={600}
            sizes="(max-width: 640px) 100vw, 600px"
            className="h-auto w-full max-w-md rounded-md border border-current/15"
            unoptimized={!product.labelPhotoUrl.startsWith("/")}
          />
        ) : (
          <p className="rounded-md border border-dashed border-current/30 p-4 text-sm">{t("noLabelPhoto")}</p>
        )}
      </section>

      <LabelDetails product={product} locale={locale} />

      {howToUse ? (
        <section className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{t("howToUse")}</h2>
          <p>
            <SampleText value={howToUse} />
          </p>
        </section>
      ) : null}

      {sourcing ? (
        <section className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{t("sourcing")}</h2>
          <p>
            <SampleText value={sourcing} />
          </p>
        </section>
      ) : null}

      <p>
        {/* Lab reports list from task 3.4, filtered to this product. */}
        <Link className="underline" href={{ pathname: "/lab-reports", query: { product: product.slug } }}>
          {t("labReport")}
        </Link>
      </p>
    </>
  );
}

/** Factual badges only: each comes from a recorded fact, never free text. */
function Badges({ badges, labels }: { badges: Badge[]; labels: Record<Badge, string> }) {
  if (badges.length === 0) return null;
  return (
    <ul className="mt-1 flex flex-wrap gap-2" aria-label="Badges">
      {badges.map((badge) => (
        <li key={badge} className="rounded-full border border-current/30 px-3 py-1 text-sm">
          {labels[badge]}
        </li>
      ))}
    </ul>
  );
}

function toPickerPacks(product: ShopProduct): PickerPack[] {
  return product.packSizes.map((pack) => ({
    id: pack.id,
    sku: pack.sku,
    grams: pack.grams,
    pricePaise: pack.pricePaise,
    mrpPaise: pack.mrpPaise,
    per100gPaise: pricePer100g(pack.pricePaise, pack.grams),
    savingPaise: savingAgainstMrp(pack.pricePaise, pack.mrpPaise),
    inStock: pack.stock > 0,
  }));
}
