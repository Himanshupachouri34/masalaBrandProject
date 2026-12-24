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
    const seller = parseSellerDetails(SAMPLE_SETTINGS, "09");
    expect(seller.gstin).toBe("SAMPLE-09AAAAA0000A1Z5");
    expect(seller.addressLines).toEqual([
      "SAMPLE-1 Sample Road",
      "SAMPLE-Industrial Area, Hathras",
      "Uttar Pradesh 204101",
    ]);
  });

  it("names every missing setting", () => {
    expect(() => parseSellerDetails({}, "09")).toThrow(/invoiceSellerGstin[\s\S]*npm run db:seed/);
  });

  it("accepts well-formed real values", () => {
    expect(parseSellerDetails(real, "09").gstin).toBe("09ABCDE1234F1Z5");
  });

  it("checks real GSTIN, FSSAI and HSN values", () => {
    expect(() => parseSellerDetails({ ...real, invoiceSellerGstin: "09ABCDE1234F1Z" }, "09")).toThrow(
      /GSTIN/,
    );
    expect(() => parseSellerDetails({ ...real, invoiceSellerGstin: "27ABCDE1234F1Z5" }, "09")).toThrow(
      /not for state 09/,
    );
    expect(() => parseSellerDetails({ ...real, invoiceSellerFssai: "1234" }, "09")).toThrow(/14 digits/);
    expect(() => parseSellerDetails({ ...real, invoiceDefaultHsn: "91" }, "09")).toThrow(/HSN/);
    expect(() => parseSellerDetails(real, "99")).toThrow(/state/);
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
    const loaded = await loadSellerDetails(db, "09");
    expect(loaded.invoicePrefix).toBe("SAMPLE");
    expect(loaded.stateCode).toBe("09");
  });
});
