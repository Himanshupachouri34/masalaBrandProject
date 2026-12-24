import { describe, expect, it } from "vitest";
import { PRIVACY_CONTACT_KEYS, toPrivacyContact } from "@/lib/legal/privacy-contact";

describe("toPrivacyContact", () => {
  it("reads the name and email from site settings", () => {
    const contact = toPrivacyContact([
      { key: "brandName", value: "SAMPLE-Masala Co." },
      { key: PRIVACY_CONTACT_KEYS.name, value: "SAMPLE-Privacy Officer" },
      { key: PRIVACY_CONTACT_KEYS.email, value: " SAMPLE-privacy@sample.invalid " },
    ]);
    expect(contact).toEqual({
      name: "SAMPLE-Privacy Officer",
      email: "SAMPLE-privacy@sample.invalid",
    });
  });

  it("refuses to build a notice with no contact", () => {
    expect(() => toPrivacyContact([])).toThrow(/db:seed/);
    expect(() =>
      toPrivacyContact([
        { key: PRIVACY_CONTACT_KEYS.name, value: "SAMPLE-Privacy Officer" },
        { key: PRIVACY_CONTACT_KEYS.email, value: "   " },
      ]),
    ).toThrow(/privacy contact/);
  });
});
