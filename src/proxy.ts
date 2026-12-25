import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { localeOfPath, pathDecodesCleanly } from "./lib/url/path";

const handleLanguage = createMiddleware(routing);

// Paths outside the shop: no language prefix, only the bad-address check.
const OUTSIDE_SHOP = /^\/(api|admin)(\/|$)/;

// An address no page uses, so rewriting to it renders the normal 404 page.
const NOT_FOUND_PATH = "_not-found";

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // A malformed percent-escape (for example /en/batch/%E0%A4%A) would
  // otherwise make Next.js fail with a bare 500 while decoding the route.
  if (!pathDecodesCleanly(pathname)) {
    if (OUTSIDE_SHOP.test(pathname)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const locale = localeOfPath(pathname, routing.locales, routing.defaultLocale);
    return NextResponse.rewrite(new URL(`/${locale}/${NOT_FOUND_PATH}`, request.url), { status: 404 });
  }

  if (OUTSIDE_SHOP.test(pathname)) {
    return NextResponse.next();
  }

  // Shop pages get a language prefix (/en, /hi).
  return handleLanguage(request);
}

export const config = {
  // Everything except Next.js internals and files with an extension. Admin
  // and API paths only get the bad-address check above.
  matcher: "/((?!_next|_vercel|.*\\..*).*)",
};
