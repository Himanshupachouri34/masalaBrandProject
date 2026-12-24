import { describe, expect, it } from "vitest";
import {
  claimProblems,
  claimsIn,
  factualBadges,
  isApprovalValid,
  PRODUCT_CLAIM_FIELDS,
  type GuardedClaim,
} from "@/lib/catalog/claims";
import { SAMPLE_PAGES, SAMPLE_PRODUCTS } from "../../prisma/seed";

describe("claimsIn", () => {
  it("spots organic and Jaivik in English and Hindi", () => {
    for (const text of ["Organic haldi", "ORGANICALLY grown", "Jaivik masala", "जैविक हल्दी", "ऑर्गेनिक"]) {
      expect(claimsIn(text), text).toContain("ORGANIC");
    }
  });

  it("isn't fooled by spacing or invisible characters", () => {
    expect(claimsIn("Org\u200Banic")).toContain("ORGANIC");
    expect(claimsIn("Hathras   Hing")).toContain("GI_HATHRAS_HING");
    expect(claimsIn("HathrasHing")).toContain("GI_HATHRAS_HING");
  });

  it("spots the GI name but not Hathras on its own", () => {
    expect(claimsIn("Real Hathras Hing")).toEqual(["GI_HATHRAS_HING"]);
    expect(claimsIn("हाथरस हींग")).toEqual(["GI_HATHRAS_HING"]);
    expect(claimsIn("Hing compounded in Hathras")).toEqual([]);
  });

  it("spots health claims", () => {
    for (const text of ["Boosts immunity", "Cures cough", "helps diabetes", "रोग प्रतिरोधक क्षमता"]) {
      expect(claimsIn(text), text).toContain("HEALTH");
    }
  });

  it("leaves ordinary words alone", () => {
    for (const text of ["Inorganic? no", "treaty", "healthy-looking colour", "preventive", "Haldi (Turmeric)"]) {
      expect(claimsIn(text), text).toEqual([]);
    }
  });
});

describe("claimProblems", () => {
  const fields = { nameEn: "Name (English)", shortDescriptionEn: "Short description (English)" };

  it("refuses organic without a certificate", () => {
    const problems = claimProblems({ fields, values: { nameEn: "Organic Haldi" }, approved: new Set() });
    expect(problems).toEqual(["Name (English) says organic or Jaivik, but no organic certificate is recorded"]);
  });

  it("allows organic once a certificate is recorded", () => {
    const approved = new Set<GuardedClaim>(["ORGANIC"]);
    expect(claimProblems({ fields, values: { nameEn: "Organic Haldi" }, approved })).toEqual([]);
  });

  it("refuses health claims even with every approval", () => {
    const approved = new Set<GuardedClaim>(["ORGANIC", "GI_HATHRAS_HING"]);
    const problems = claimProblems({ fields, values: { shortDescriptionEn: "Boosts immunity" }, approved });
    expect(problems).toHaveLength(1);
  });
});

describe("isApprovalValid", () => {
  const today = new Date("2026-12-24T10:00:00Z");
  it("counts the last valid day and no-expiry approvals", () => {
    expect(isApprovalValid(null, today)).toBe(true);
    expect(isApprovalValid(new Date("2026-12-24"), today)).toBe(true);
    expect(isApprovalValid(new Date("2026-12-23"), today)).toBe(false);
  });
});

describe("factualBadges", () => {
  it("only shows badges backed by data", () => {
    expect(factualBadges(true, new Set())).toEqual(["VEG"]);
    expect(factualBadges(false, new Set<GuardedClaim>(["ORGANIC"]))).toEqual(["ORGANIC_CERTIFIED"]);
  });
});

describe("seed data", () => {
  it("makes no guarded claim, so it saves without approvals", () => {
    for (const product of SAMPLE_PRODUCTS) {
      const values = product as unknown as Record<string, string>;
      expect(claimProblems({ fields: PRODUCT_CLAIM_FIELDS, values, approved: new Set() }), product.slug).toEqual([]);
    }
    for (const page of SAMPLE_PAGES) {
      const text = `${page.titleEn} ${page.titleHi} ${page.bodyEn} ${page.bodyHi}`;
      expect(claimsIn(text), page.slug).toEqual([]);
    }
  });
});
