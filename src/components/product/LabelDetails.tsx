import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { SampleTag } from "@/components/sample/SampleTag";
import { SampleText } from "@/components/sample/SampleText";
import type { Locale } from "@/i18n/routing";
import type { ShopProduct } from "@/lib/catalog/shop";
import { formatInr } from "@/lib/money/gst";
import { isSampleValue } from "@/lib/sample";

/**
 * The label details block (task 1.2): what the printed pack says, shown in
 * full on the product page.
 */
export async function LabelDetails({ product, locale }: { product: ShopProduct; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Label" });
  const hi = locale === "hi";
  const sample = isSampleValue(product.nameEn);

  const nutrition: Array<[string, string]> = [
    [t("energy"), product.nutritionEnergy],
    [t("protein"), product.nutritionProtein],
    [t("carbohydrate"), product.nutritionCarbohydrate],
    [t("sugars"), product.nutritionSugars],
    [t("fat"), product.nutritionFat],
    [t("saturatedFat"), product.nutritionSaturatedFat],
    [t("sodium"), product.nutritionSodium],
  ];

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-current/20 p-4" aria-labelledby="label-details">
      <h2 id="label-details" className="text-lg font-semibold">
        {t("heading")}
      </h2>

      <dl className="flex flex-col gap-3">
        <Row term={t("name")}>
          <span className="inline-flex items-center gap-2">
            <VegMark isVeg={product.isVeg} label={product.isVeg ? t("veg") : t("nonVeg")} />
            <SampleText value={hi ? product.nameHi : product.nameEn} />
          </span>
        </Row>
        <Row term={t("ingredients")}>
          <SampleText value={hi ? product.ingredientsHi : product.ingredientsEn} />
        </Row>
        <Row term={t("netQuantity")}>
          {product.packSizes.map((p) => t("grams", { grams: String(p.grams) })).join(" · ")}
        </Row>
        <Row term={t("mrp")}>
          {product.packSizes
            .map((p) => `${t("grams", { grams: String(p.grams) })}: ${formatInr(p.mrpPaise, locale)}`)
            .join(" · ")}
          {sample ? <SampleTag /> : null}
        </Row>
        <Row term={t("packedBy")}>
          <SampleText value={product.manufacturerName} />
          <br />
          <SampleText value={product.manufacturerAddress} />
        </Row>
        <Row term={t("fssai")}>
          <span className="inline-flex items-center gap-2">
            {/* Placeholder mark: the official FSSAI logo file goes in before production. */}
            <span className="rounded border border-current px-1 text-xs font-bold" aria-hidden="true">
              FSSAI
            </span>
            <SampleText value={product.fssaiLicence} />
          </span>
        </Row>
        <Row term={t("allergens")}>
          <SampleText value={hi ? product.allergenNoteHi : product.allergenNoteEn} />
        </Row>
      </dl>

      <table className="w-full border-collapse text-left text-sm">
        <caption className="mb-2 text-left font-semibold">{t("nutrition")}</caption>
        <thead>
          <tr className="border-b border-current/20">
            <th scope="col" className="py-2">
              {t("nutrient")}
            </th>
            <th scope="col" className="py-2">
              {t("amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {nutrition.map(([label, value]) => (
            <tr key={label} className="border-b border-current/10">
              <th scope="row" className="py-2 font-normal">
                {label}
              </th>
              <td className="py-2">
                <SampleText value={value} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm font-semibold">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The green (veg) or brown (non-veg) square-and-dot mark from food labels. */
function VegMark({ isVeg, label }: { isVeg: boolean; label: string }) {
  const colour = isVeg ? "#138808" : "#7b3f00";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-flex size-5 shrink-0 items-center justify-center border-2"
      style={{ borderColor: colour }}
    >
      <span className="size-2.5 rounded-full" style={{ backgroundColor: colour }} />
    </span>
  );
}
