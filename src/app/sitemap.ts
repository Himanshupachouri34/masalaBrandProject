import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { routing } from "@/i18n/routing";
import { listPublicReports } from "@/lib/batches/public";
import { getEnv } from "@/lib/env";
import { buildSitemap, SITEMAP_SHOP_PATHS } from "@/lib/seo/sitemap";

// GET /sitemap.xml (task 11.3). Built on each request, so new lab reports
// appear straight away and `next build` needs no database.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  let batchPaths: string[] = [];
  try {
    batchPaths = (await listPublicReports()).map((batch) => `/batch/${encodeURIComponent(batch.code)}`);
  } catch (error) {
    // Without the database the sitemap still lists the fixed pages.
    console.error("Sitemap: could not read lab reports", error);
  }
  return buildSitemap({
    siteUrl: getEnv().SITE_URL,
    locales: routing.locales,
    defaultLocale: routing.defaultLocale,
    paths: [...SITEMAP_SHOP_PATHS, ...batchPaths],
  });
}
