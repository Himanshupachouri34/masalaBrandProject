import { useTranslations } from "next-intl";
import { ProductCard } from "@/components/product/product-card";
import { Container } from "@/components/ui/container";
import { SampleTag } from "@/components/ui/sample-tag";
import type { Collection, CollectionProduct } from "@/lib/collections";

/**
 * One collection page: title, a line about it, and a two-column grid of
 * product cards (an empty state until the catalogue, task F3, is in).
 * Product links go to /products/<slug>, task 1.1's product page.
 */
export function CollectionView({
  collection,
  products,
}: {
  collection: Collection;
  products: CollectionProduct[];
}) {
  const t = useTranslations("Collections");

  return (
    <main id="main" className="flex-1 py-6">
      <Container className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold sm:text-3xl">{t(`${collection.messageKey}.title`)}</h1>
          <p className="text-muted">{t(`${collection.messageKey}.intro`)}</p>
        </header>
        {products.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {products.map((product) => (
              <li key={product.slug} className="flex">
                <ProductCard
                  className="w-full"
                  href={`/products/${product.slug}`}
                  name={product.name}
                  altName={product.altName}
                  packLabel={product.packLabel}
                  price={product.pricePaise}
                  priceFrom={product.priceFrom}
                  isSample
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-4">
            <SampleTag />
            <span>{t("empty")}</span>
          </p>
        )}
      </Container>
    </main>
  );
}
