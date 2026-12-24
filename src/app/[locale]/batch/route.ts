import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { normalizeBatchCode } from "@/lib/batches/code";

// GET /en/batch?code=<typed code>: the batch-number box (task 3.4) posts
// here as a plain form, so it works without JavaScript. Opens the batch
// page; the page itself explains an unknown code.
export async function GET(request: Request, ctx: RouteContext<"/[locale]/batch">) {
  const { locale: requested } = await ctx.params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const url = new URL(request.url);
  const code = normalizeBatchCode(url.searchParams.get("code") ?? "");

  const target = code
    ? `/${locale}/batch/${encodeURIComponent(code)}`
    : `/${locale}/lab-reports`;
  return Response.redirect(new URL(target, url), 303);
}
