import { describe, expect, it } from "vitest";
import { languageAlternates } from "@/i18n/alternates";
import { routing } from "@/i18n/routing";

describe("language choice is remembered (task 6.3)", () => {
  it("keeps the NEXT_LOCALE cookie for a year, not just until the browser closes", () => {
    // next-intl names it NEXT_LOCALE by default.
    expect(routing.localeCookie).toMatchObject({ maxAge: 60 * 60 * 24 * 365 });
  });

  it("marks the cookie Secure in production only", () => {
    const secure = (routing.localeCookie as { secure?: boolean }).secure;
    expect(secure).toBe(process.env.NODE_ENV === "production");
  });

  it("defaults to English", () => {
    expect(routing.defaultLocale).toBe("en");
  });
});

describe("languageAlternates", () => {
  it("marks a page's language versions for search engines", () => {
    expect(languageAlternates("hi", "/shop/hing")).toEqual({
      canonical: "/hi/shop/hing",
      languages: { en: "/en/shop/hing", hi: "/hi/shop/hing", "x-default": "/shop/hing" },
    });
  });

  it("handles the home page and trailing slashes", () => {
    expect(languageAlternates("en", "/")).toEqual({
      canonical: "/en",
      languages: { en: "/en", hi: "/hi", "x-default": "/" },
    });
    expect(languageAlternates("en", "/our-story/").canonical).toBe("/en/our-story");
  });

  it("falls back to English for an unknown language", () => {
    expect(languageAlternates("fr", "/shop").canonical).toBe("/en/shop");
  });
});
