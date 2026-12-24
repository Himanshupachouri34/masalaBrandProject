import type { Locale } from "./routing";

/**
 * Both names of a product (task 6.3): the name in the page's language
 * first, the other one in brackets, as in "हल्दी (Haldi)" on Hindi pages
 * and "Haldi (हल्दी)" on English pages. Takes the catalogue's nameEn and
 * nameHi fields (task F3). Pass the result to ProductCard's name and altName,
 * or show `altName` beside the heading on the product page.
 *
 * If both names are the same, or one is missing, there is no altName.
 */
export function bothNames(
  locale: Locale | string,
  { nameEn, nameHi }: { nameEn: string; nameHi: string },
): { name: string; altName?: string } {
  const hi = locale === "hi";
  const name = (hi ? nameHi : nameEn) || nameEn || nameHi;
  const other = hi ? nameEn : nameHi;
  return other && other !== name ? { name, altName: other } : { name };
}
