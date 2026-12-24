import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { PrivacyNotice } from "@/components/checkout/PrivacyNotice";

// The real Link needs the Next.js router. A plain anchor with the language
// prefix is enough to check where the notice links; the e2e test covers the
// real Link on a running site.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={`/test-locale${href}`} {...rest}>
      {children}
    </a>
  ),
}));

// The grievance officer from the seed file (task 4.2 decided they are the privacy contact).
const sampleContact = { name: "SAMPLE-Sample Officer", email: "SAMPLE-grievance@sample.invalid" };

function render(locale: "en" | "hi", contact = sampleContact) {
  const messages = locale === "en" ? en : hi;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <PrivacyNotice contact={contact} />
    </NextIntlClientProvider>,
  );
}

describe("PrivacyNotice", () => {
  it.each(["en", "hi"] as const)("links to the privacy page (%s)", (locale) => {
    expect(render(locale)).toMatch(/<a href="\/test-locale\/privacy"[^>]*>[^<]+<\/a>/);
  });

  it.each(["en", "hi"] as const)("names the privacy contact (%s)", (locale) => {
    const html = render(locale);
    expect(html).toContain("SAMPLE-Sample Officer");
    expect(html).toContain("SAMPLE-grievance@sample.invalid");
  });

  it("shows a sample email as text, never as a mailto: link", () => {
    expect(render("en")).not.toContain("mailto:");
  });

  it("links a real email", () => {
    const html = render("en", { name: "Grievance Officer", email: "grievance@example.com" });
    expect(html).toContain('href="mailto:grievance@example.com"');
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

  it("marks every Hindi notice string as SAMPLE placeholder text", () => {
    const values = [...Object.values(hi.PrivacyNotice), ...Object.values(hi.PrivacyNoticePreview)];
    for (const value of values) {
      expect(value.startsWith("SAMPLE-")).toBe(true);
    }
  });

  it("has the same notice keys in English and Hindi", () => {
    expect(Object.keys(hi.PrivacyNotice).sort()).toEqual(Object.keys(en.PrivacyNotice).sort());
    expect(Object.keys(hi.PrivacyNoticePreview).sort()).toEqual(
      Object.keys(en.PrivacyNoticePreview).sort(),
    );
  });
});
