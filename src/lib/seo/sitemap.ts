import type { MetadataRoute } from "next";

/**
 * Shop pages that belong in the sitemap (task 11.3), as paths without the
 * language prefix. Each one is listed once per language, with hreflang
 * alternates, so search engines see /en/... and /hi/... as one page.
 *
 * Add a path here when its page ships:
 * TODO(1.1, developer-2): product pages, from the Product model (F3).
 * TODO(2.2, developer-3): combo pages.
 * TODO(8.1, developer / 8.2, developer-2): origin pages.
 * TODO(4.1, developer): policy pages.
 */
export const SITEMAP_SHOP_PATHS = ["/", "/contact", "/lab-reports"] as const;

export type SitemapInput = {
  siteUrl: string;
  locales: readonly string[];
  defaultLocale: string;
  /** Extra shop paths, such as one per public batch page. */
  paths: readonly string[];
};

function joinUrl(siteUrl: string, locale: string, path: string): string {
  const base = siteUrl.endsWith("/") ? siteUrl.slice(0, -1) : siteUrl;
  const rest = path === "/" ? "" : path;
  return `${base}/${locale}${rest}`;
}

/** One sitemap entry per page and language, each listing every language version. */
export function buildSitemap({ siteUrl, locales, defaultLocale, paths }: SitemapInput): MetadataRoute.Sitemap {
  const unique = [...new Set(paths)];
  return unique.flatMap((path) => {
    const languages: Record<string, string> = Object.fromEntries(
      locales.map((locale) => [locale, joinUrl(siteUrl, locale, path)]),
    );
    languages["x-default"] = joinUrl(siteUrl, defaultLocale, path);
    return locales.map((locale) => ({
      url: joinUrl(siteUrl, locale, path),
      alternates: { languages },
    }));
  });
}

/** Paths kept out of search: admin (plan: "admin pages are blocked"), APIs and private pages. */
export function disallowedPaths(locales: readonly string[]): string[] {
  const perLocale = (path: string) => locales.map((locale) => `/${locale}${path}`);
  return [
    "/admin",
    "/api/",
    // A customer's own payment and result pages.
    ...perLocale("/pay/"),
    // Dummy-build helper pages.
    ...perLocale("/sample-whatsapp"),
    ...perLocale("/preview/"),
    ...perLocale("/design-system"),
  ];
}
