import { describe, expect, it } from "vitest";
import { languageAlternates } from "@/i18n/alternates";
import { bothNames } from "@/i18n/names";
import { routing } from "@/i18n/routing";

describe("language choice is remembered (task 6.3)", () => {
  it("keeps the NEXT_LOCALE cookie for a year, not just until the browser closes", () => {
    // next-intl names it NEXT_LOCALE by default.
    expect(routing.localeCookie).toMatchObject({ maxAge: 60 * 60 * 24 * 365 });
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

describe("bothNames", () => {
  const haldi = { nameEn: "Haldi", nameHi: "हल्दी" };

  it("puts the page's language first and the other in brackets", () => {
    expect(bothNames("en", haldi)).toEqual({ name: "Haldi", altName: "हल्दी" });
    expect(bothNames("hi", haldi)).toEqual({ name: "हल्दी", altName: "Haldi" });
  });

  it("shows one name when the other is missing or the same", () => {
    expect(bothNames("hi", { nameEn: "Hing", nameHi: "" })).toEqual({ name: "Hing" });
    expect(bothNames("en", { nameEn: "Combo", nameHi: "Combo" })).toEqual({ name: "Combo" });
  });
});
