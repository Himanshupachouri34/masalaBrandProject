import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Shop pages get a language prefix (/en, /hi). Admin, API, Next.js
  // internals and files with an extension are left alone.
  matcher: "/((?!api|admin|_next|_vercel|.*\\..*).*)",
};
