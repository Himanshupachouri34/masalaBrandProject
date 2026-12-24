import { describe, expect, it } from "vitest";
import { PRIVACY_CONTACT_KEYS, toPrivacyContact } from "@/lib/legal/privacy-contact";

describe("toPrivacyContact", () => {
  it("uses the grievance officer, so the notice and the footer name one person", () => {
    expect(PRIVACY_CONTACT_KEYS).toEqual({
      name: "grievanceOfficerName",
      email: "grievanceOfficerEmail",
    });
  });

  it("reads the name and email from site settings", () => {
    const contact = toPrivacyContact([
      { key: "brandName", value: "SAMPLE-Masala Co." },
      { key: PRIVACY_CONTACT_KEYS.name, value: "SAMPLE-Sample Officer" },
      { key: PRIVACY_CONTACT_KEYS.email, value: " SAMPLE-grievance@sample.invalid " },
    ]);
    expect(contact).toEqual({
      name: "SAMPLE-Sample Officer",
      email: "SAMPLE-grievance@sample.invalid",
    });
  });

  it("refuses to build a notice with no contact", () => {
    expect(() => toPrivacyContact([])).toThrow(/db:seed/);
    expect(() =>
      toPrivacyContact([
        { key: PRIVACY_CONTACT_KEYS.name, value: "SAMPLE-Sample Officer" },
        { key: PRIVACY_CONTACT_KEYS.email, value: "   " },
      ]),
    ).toThrow(/privacy contact/);
  });
});
