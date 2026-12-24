import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { isValidBatchCode, normalizeBatchCode } from "@/lib/batches/code";

// GET /en/batch?code=<typed code>: the batch-number box (task 3.4) sends
// its plain form here, so it works without JavaScript.
// - A valid code opens /<locale>/batch/<CODE>; that page explains an
//   unknown or not-on-sale batch.
// - A code that breaks the format is rejected back to the box (Tech Lead's
//   rule), with what was typed.
// - An empty box goes to the reports list.
export async function GET(request: Request, ctx: RouteContext<"/[locale]/batch">) {
  const { locale: requested } = await ctx.params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const url = new URL(request.url);
  const typed = (url.searchParams.get("code") ?? "").slice(0, 60);
  const code = normalizeBatchCode(typed);

  let target = `/${locale}/lab-reports`;
  if (code && isValidBatchCode(code)) {
    target = `/${locale}/batch/${encodeURIComponent(code)}`;
  } else if (code) {
    target = `/${locale}/lab-reports?invalid=${encodeURIComponent(typed.trim())}`;
  }
  return Response.redirect(new URL(target, url), 303);
}
