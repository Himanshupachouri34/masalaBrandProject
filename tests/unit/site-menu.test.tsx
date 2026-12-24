import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteMenu } from "@/components/layout/site-menu";
import { MENU_ITEMS } from "@/components/layout/site-menu-items";
import { COLLECTIONS, findCollection, getCollectionProducts, SUB_COLLECTION_SLUGS } from "@/lib/collections";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

function render(locale: "en" | "hi") {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : hi}>
      <SiteMenu />
    </NextIntlClientProvider>,
  );
}

describe("site menu (task 1.4)", () => {
  it("lists the six items from the plan, in order", () => {
    expect(MENU_ITEMS.map((item) => item.href)).toEqual([
      "/shop",
      "/shop/hing",
      "/shop/blends",
      "/shop/combos",
      "/lab-reports",
      "/our-story",
    ]);
  });

  it.each(["en", "hi"] as const)("links every item in the page's language (%s)", (locale) => {
    const html = render(locale);
    for (const item of MENU_ITEMS) {
      expect(html).toContain(`href="/${locale}${item.href}"`);
    }
    expect(html).toContain(locale === "en" ? ">Lab reports<" : ">लैब रिपोर्ट<");
  });

  it("has a 48 px menu button that says what it does", () => {
    const html = render("en");
    expect(html).toMatch(/<button[^>]*aria-label="Open menu"[^>]*class="[^"]*min-h-tap min-w-tap/);
  });

  it("tells screen readers the menu starts closed", () => {
    expect(render("en")).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-label="Open menu"/);
  });
});

describe("collections", () => {
  it("has a page for each sub-collection and none for 'all' (that is /shop)", () => {
    expect(SUB_COLLECTION_SLUGS).toEqual(["hing", "blends", "combos"]);
    expect(findCollection("hing")?.path).toBe("/shop/hing");
    expect(findCollection("nope")).toBeUndefined();
  });

  it("has a title and intro in both languages for every collection", () => {
    for (const { messageKey } of COLLECTIONS) {
      for (const messages of [en, hi]) {
        const entry = messages.Collections[messageKey];
        expect(entry.title).toBeTruthy();
        expect(entry.intro).toBeTruthy();
      }
    }
  });

  it("shows no products until the catalogue (F3) is wired in", async () => {
    expect(await getCollectionProducts(COLLECTIONS[0])).toEqual([]);
  });
});
