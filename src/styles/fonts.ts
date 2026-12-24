import { Noto_Sans_Devanagari } from "next/font/google";

/**
 * The brand font: Noto Sans Devanagari, Devanagari and Latin subsets only.
 *
 * - next/font downloads the files at build time and serves them from this
 *   site, so the browser never calls Google. `npm run dev` and `npm run build`
 *   need internet the first time; after that the files are cached in .next.
 * - display "optional": the browser uses the font only if it arrives within
 *   about 100 ms, otherwise it keeps the fallback for that page view. Text
 *   never swaps font mid-read, so Hindi renders without a layout jump.
 *   On Android the fallback is usually Noto Sans Devanagari anyway.
 * - Preloaded, so on a normal connection it arrives in time.
 */
export const brandFont = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  display: "optional",
  preload: true,
  variable: "--font-brand",
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});
