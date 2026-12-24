import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { PrivacyNotice } from "@/components/checkout/PrivacyNotice";

// The real Link needs the Next.js router. A plain anchor with the language
// prefix is enough to check where the notice links; the e2e test covers the
// real Link on a running site.
vi.mock("@/i18n/navigation", async () => {
  const react = await import("react");
  return {
    Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) =>
      react.createElement("a", { href: `/test-locale${href}`, ...rest }, children),
  };
});

const contact = { name: "SAMPLE-Privacy Officer", email: "SAMPLE-privacy@sample.invalid" };

function render(locale: "en" | "hi") {
  const messages = locale === "en" ? en : hi;
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages,
      children: createElement(PrivacyNotice, { contact }),
    }),
  );
}

describe("PrivacyNotice", () => {
  it.each(["en", "hi"] as const)("links to the privacy page (%s)", (locale) => {
    expect(render(locale)).toMatch(/<a href="\/test-locale\/privacy"[^>]*>[^<]+<\/a>/);
  });

  it.each(["en", "hi"] as const)("names the privacy contact (%s)", (locale) => {
    const html = render(locale);
    expect(html).toContain("SAMPLE-Privacy Officer");
    expect(html).toContain('href="mailto:SAMPLE-privacy@sample.invalid"');
  });

  it.each(["en", "hi"] as const)("leaves the marketing box unticked (%s)", (locale) => {
    const html = render(locale);
    const boxes = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    expect(boxes).toHaveLength(1);
    expect(boxes[0]).toContain('name="marketingOptIn"');
    expect(boxes[0]).not.toMatch(/\bchecked\b/);
  });

  it("is marked as draft text that needs legal review", () => {
    expect(render("en")).toContain("Draft text: needs legal review before launch");
  });

  it("has the same notice keys in English and Hindi", () => {
    expect(Object.keys(hi.PrivacyNotice).sort()).toEqual(Object.keys(en.PrivacyNotice).sort());
    expect(Object.keys(hi.PrivacyNoticePreview).sort()).toEqual(
      Object.keys(en.PrivacyNoticePreview).sort(),
    );
  });
});
