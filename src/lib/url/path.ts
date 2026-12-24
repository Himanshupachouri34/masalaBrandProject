/**
 * True when every segment of a URL path decodes cleanly. A malformed
 * percent-escape (such as "%E0%A4%A") makes Next.js throw while it decodes
 * a dynamic route segment, which shows a bare 500; src/proxy.ts uses this
 * to answer with the normal 404 instead.
 */
export function pathDecodesCleanly(pathname: string): boolean {
  try {
    for (const segment of pathname.split("/")) decodeURIComponent(segment);
    return true;
  } catch {
    return false;
  }
}

/** The language a shop path starts with, or the default, for the 404 page. */
export function localeOfPath<const L extends string>(pathname: string, locales: readonly L[], fallback: L): L {
  const first = pathname.split("/")[1] ?? "";
  return (locales as readonly string[]).includes(first) ? (first as L) : fallback;
}
