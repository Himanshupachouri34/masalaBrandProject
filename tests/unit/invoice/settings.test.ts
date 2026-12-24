import { describe, expect, it } from "vitest";
import { loadSellerDetails, parseSellerDetails } from "@/lib/invoice/settings";
import { SAMPLE_SETTINGS } from "./fixtures";

const real = {
  ...SAMPLE_SETTINGS,
  invoiceSellerLegalName: "Masala Co. Private Limited",
  invoiceSellerGstin: "09ABCDE1234F1Z5",
  invoiceSellerFssai: "12345678901234",
  invoiceDefaultHsn: "091091",
  invoiceNumberPrefix: "HM",
};

describe("parseSellerDetails", () => {
  it("reads the sample settings", () => {
    const seller = parseSellerDetails(SAMPLE_SETTINGS);
    expect(seller.gstin).toBe("SAMPLE-09AAAAA0000A1Z5");
    expect(seller.chargesGstRate).toBe(5);
    expect(seller.addressLines).toEqual([
      "SAMPLE-1 Sample Road",
      "SAMPLE-Industrial Area, Hathras",
      "Uttar Pradesh 204101",
    ]);
  });

  it("names every missing setting", () => {
    expect(() => parseSellerDetails({})).toThrow(/invoiceSellerGstin[\s\S]*npm run db:seed/);
  });

  it("accepts well-formed real values", () => {
    expect(parseSellerDetails(real).gstin).toBe("09ABCDE1234F1Z5");
  });

  it("checks real GSTIN, FSSAI and HSN values", () => {
    expect(() => parseSellerDetails({ ...real, invoiceSellerGstin: "09ABCDE1234F1Z" })).toThrow(
      /GSTIN/,
    );
    expect(() => parseSellerDetails({ ...real, invoiceSellerGstin: "27ABCDE1234F1Z5" })).toThrow(
      /not for state 09/,
    );
    expect(() => parseSellerDetails({ ...real, invoiceSellerFssai: "1234" })).toThrow(/14 digits/);
    expect(() => parseSellerDetails({ ...real, invoiceDefaultHsn: "91" })).toThrow(/HSN/);
    expect(() => parseSellerDetails({ ...real, invoiceSellerStateCode: "99" })).toThrow(/state/);
    expect(() => parseSellerDetails({ ...real, invoiceChargesGstRate: "7" })).toThrow(/not a GST rate/);
  });
});

describe("loadSellerDetails", () => {
  it("reads the invoice keys from SiteSetting", async () => {
    const db = {
      siteSetting: {
        findMany: async () =>
          Object.entries(SAMPLE_SETTINGS).map(([key, value]) => ({ key, value })),
      },
    };
    expect((await loadSellerDetails(db)).invoicePrefix).toBe("SAMPLE");
  });
});
