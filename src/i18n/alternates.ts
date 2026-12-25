import type { Metadata } from "next";
import { routing, type Locale } from "./routing";

/**
 * Tells search engines which language a page is in and where its other
 * language version is (task 6.3). Use it in every shop page's metadata:
 *
 *   export async function generateMetadata({ params }) {
 *     const { locale } = await params;
 *     return { title: "...", alternates: languageAlternates(locale, "/shop") };
 *   }
 *
 * `path` is the page's path without the language, starting with "/"
 * ("/" for the home page). Adds the canonical address, one hreflang link
 * per language, and x-default (the address without a language, which sends
 * visitors to their remembered or browser language). Addresses are made
 * absolute from SITE_URL by metadataBase in src/app/[locale]/layout.tsx.
 */
export function languageAlternates(locale: string, path: string): NonNullable<Metadata["alternates"]> {
  const clean = path === "/" ? "" : path.replace(/\/+$/, "");
  const languages: Record<string, string> = {};
  for (const l of routing.locales) {
    languages[l] = `/${l}${clean}`;
  }
  languages["x-default"] = clean || "/";
  const current = (routing.locales as readonly string[]).includes(locale)
    ? (locale as Locale)
    : routing.defaultLocale;
  return { canonical: `/${current}${clean}`, languages };
}
