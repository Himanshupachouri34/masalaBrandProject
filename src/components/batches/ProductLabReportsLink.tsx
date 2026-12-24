import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * Link from a product page to that product's lab reports (task 3.4).
 * For the product page template (task 1.1): <ProductLabReportsLink productSlug={product.slug} />
 */
export function ProductLabReportsLink({ productSlug }: { productSlug: string }) {
  const t = useTranslations("LabReports");
  return (
    <Link className="underline" href={{ pathname: "/lab-reports", query: { product: productSlug } }}>
      {t("productLink")}
    </Link>
  );
}
