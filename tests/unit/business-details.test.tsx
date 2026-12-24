import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import { BusinessDetailList, DETAIL_GROUPS, type DetailGroup } from "@/components/legal/business-details";
import {
  BUSINESS_DETAIL_KEYS,
  emailHref,
  hasSampleDetails,
  phoneHref,
  toBusinessDetails,
  type BusinessDetailField,
} from "@/lib/legal/business-details";

// The seed's task 4.2 values, as SiteSetting rows.
const sampleRows = [
  { key: "legalName", value: "SAMPLE-Masala Co. Private Limited" },
  { key: "registeredAddress", value: "SAMPLE-1 Sample Street, Hathras, Uttar Pradesh 204101" },
  { key: "dispatchAddress", value: "SAMPLE-2 Sample Godown Road, Hathras, Uttar Pradesh 204101" },
  { key: "fssaiLicence", value: "SAMPLE-FSSAI-000" },
  { key: "supportPhone", value: "SAMPLE-+91 00000 00000" },
  { key: "whatsappNumber", value: "SAMPLE-919000000000" },
  { key: "supportEmail", value: "SAMPLE-support@sample.invalid" },
  { key: "supportHours", value: "SAMPLE-Mon to Sat, 10 am to 6 pm" },
  { key: "grievanceOfficerName", value: "SAMPLE-Sample Officer" },
  { key: "grievanceOfficerDesignation", value: "SAMPLE-Grievance Officer" },
  { key: "grievanceOfficerEmail", value: "SAMPLE-grievance@sample.invalid" },
  { key: "grievanceOfficerPhone", value: "SAMPLE-+91 00000 00000" },
];

const allFields = Object.keys(BUSINESS_DETAIL_KEYS) as BusinessDetailField[];

function render(group: DetailGroup, locale: "en" | "hi", rows = sampleRows) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : hi}>
      <BusinessDetailList group={group} details={toBusinessDetails(rows)} locale={locale} />
    </NextIntlClientProvider>,
  );
}

describe("business details (task 4.2)", () => {
  it("the three groups together cover every field once", () => {
    const grouped = Object.values(DETAIL_GROUPS).flat();
    expect([...grouped].sort()).toEqual([...allFields].sort());
  });

  it("reads every field from its setting and treats blanks as missing", () => {
    const details = toBusinessDetails([...sampleRows.slice(1), { key: "legalName", value: "   " }]);
    expect(details.legalName).toBeNull();
    expect(details.phone).toBe("SAMPLE-+91 00000 00000");
    expect(details.whatsapp).toBe("SAMPLE-919000000000");
    expect(hasSampleDetails(details)).toBe(true);
  });

  it.each(["en", "hi"] as const)("shows every field with its sample value (%s)", (locale) => {
    const html = (Object.keys(DETAIL_GROUPS) as DetailGroup[]).map((g) => render(g, locale)).join("");
    for (const field of allFields) expect(html).toContain(`data-field="${field}"`);
    for (const { value } of sampleRows) expect(html).toContain(value);
    expect(html).toContain('data-testid="fssai-logo-placeholder"');
  });

  it.each(["en", "hi"] as const)("tags sample values with the Sample tag (%s)", (locale) => {
    const tag = (locale === "en" ? en : hi).Common.sample;
    for (const group of Object.keys(DETAIL_GROUPS) as DetailGroup[]) {
      expect(render(group, locale)).toContain(tag);
    }
  });

  it("says a missing value is not set yet instead of hiding it", () => {
    const html = render("grievance", "en", []);
    expect(html.match(/Not set yet/g)).toHaveLength(DETAIL_GROUPS.grievance.length);
  });

  it("never makes a sample phone or email tappable, so no real person is reached", () => {
    const html = render("contact", "en") + render("grievance", "en");
    expect(html).not.toContain("tel:");
    expect(html).not.toContain("mailto:");
    expect(phoneHref("SAMPLE-+91 00000 00000")).toBeNull();
    expect(emailHref("SAMPLE-grievance@sample.invalid")).toBeNull();
  });

  it("links real phone numbers and emails", () => {
    expect(phoneHref("+91 98765 43210")).toBe("tel:+919876543210");
    expect(emailHref("help@example.com")).toBe("mailto:help@example.com");
    const html = render("contact", "en", [
      { key: "supportPhone", value: "+91 98765 43210" },
      { key: "supportEmail", value: "help@example.com" },
    ]);
    expect(html).toContain('href="tel:+919876543210"');
    expect(html).toContain('href="mailto:help@example.com"');
  });

  it("points the sample WhatsApp number at the local sample page, not wa.me", () => {
    const html = render("contact", "hi");
    expect(html).toContain('href="/hi/sample-whatsapp"');
    expect(html).not.toContain("wa.me");
  });
});
