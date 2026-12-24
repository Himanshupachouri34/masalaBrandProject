import { describe, expect, it } from "vitest";
import { buildSitemap, disallowedPaths, SITEMAP_SHOP_PATHS } from "@/lib/seo/sitemap";

const locales = ["en", "hi"] as const;

describe("buildSitemap (11.3)", () => {
  const entries = buildSitemap({
    siteUrl: "http://localhost:3000/",
    locales,
    defaultLocale: "en",
    paths: [...SITEMAP_SHOP_PATHS, "/batch/SAMPLE-HALDI-2612-01", "/lab-reports"],
  });

  it("lists every page in both languages, once", () => {
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("http://localhost:3000/en");
    expect(urls).toContain("http://localhost:3000/hi");
    expect(urls).toContain("http://localhost:3000/en/lab-reports");
    expect(urls).toContain("http://localhost:3000/hi/lab-reports");
    expect(urls).toContain("http://localhost:3000/hi/batch/SAMPLE-HALDI-2612-01");
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toHaveLength(8);
  });

  it("links the language versions to each other", () => {
    const hi = entries.find((entry) => entry.url === "http://localhost:3000/hi/contact");
    expect(hi?.alternates?.languages).toEqual({
      en: "http://localhost:3000/en/contact",
      hi: "http://localhost:3000/hi/contact",
      "x-default": "http://localhost:3000/en/contact",
    });
  });

  it("never lists admin pages", () => {
    expect(entries.some((entry) => entry.url.includes("/admin"))).toBe(false);
  });
});

describe("disallowedPaths (11.3)", () => {
  it("blocks admin, APIs and private pages in both languages", () => {
    const paths = disallowedPaths(locales);
    expect(paths).toContain("/admin");
    expect(paths).toContain("/api/");
    expect(paths).toContain("/en/pay/");
    expect(paths).toContain("/hi/pay/");
  });
});
