import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { routing } from "@/i18n/routing";
import { getEnv } from "@/lib/env";
import { disallowedPaths } from "@/lib/seo/sitemap";

// GET /robots.txt (task 11.3): admin and private pages blocked, sitemap linked.
// Built per request so SITE_URL comes from the running site's settings and
// `next build` needs no .env.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const siteUrl = getEnv().SITE_URL.replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: disallowedPaths(routing.locales) },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
