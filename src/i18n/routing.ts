import { defineRouting } from "next-intl/routing";

/** One year, in seconds. */
const ONE_YEAR = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["en", "hi"],
  // English is the default (Dummy defaults in the Tech Lead's plan); Hindi is one tap away.
  defaultLocale: "en",
  // Task 6.3: the language switch remembers the choice. Choosing a language
  // stores it in the NEXT_LOCALE cookie (a preference cookie, no tracking),
  // and the next visit to "/" opens in that language. Kept for a year
  // instead of next-intl's default of until the browser closes.
  localeCookie: { maxAge: ONE_YEAR },
});

export type Locale = (typeof routing.locales)[number];
