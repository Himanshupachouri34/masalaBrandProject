import { describe, expect, it } from "vitest";
import {
  checkPincodeForCheckout,
  deliveryWindow,
  guestDetailsProblems,
  guestDetailsSchema,
  isValidPincode,
  normaliseIndianMobile,
} from "@/lib/checkout/guest";
import { InMemoryShipmentStore, MockCourier } from "@/lib/courier/mock";

const details = {
  name: "Test Shopper",
  phone: "+91 98765-43210",
  email: " Shopper@Example.TEST ",
  addressLine1: "12 Test Lane",
  city: "Hathras",
  state: "Uttar Pradesh",
  pincode: "204101",
};

describe("guest checkout by phone, no sign-up", () => {
  it("accepts a phone and address with no account or password", () => {
    const parsed = guestDetailsSchema.parse(details);
    expect(parsed.phone).toBe("9876543210");
    expect(parsed.email).toBe("shopper@example.test");
    expect(Object.keys(parsed).sort()).toEqual(
      ["addressLine1", "addressLine2", "city", "email", "name", "phone", "pincode", "state"].sort(),
    );
  });

  it("reads Indian mobile numbers typed in common ways", () => {
    for (const input of ["9876543210", "98765 43210", "+919876543210", "919876543210", "09876543210"]) {
      expect(normaliseIndianMobile(input)).toBe("9876543210");
    }
    expect(normaliseIndianMobile("12345")).toBeNull();
    expect(normaliseIndianMobile("5876543210")).toBeNull(); // mobiles start 6–9
  });

  it("names each field that needs fixing", () => {
    expect(guestDetailsProblems(details)).toEqual([]);
    expect(guestDetailsProblems({ ...details, phone: "123", pincode: "012345", name: "" }).sort()).toEqual(
      ["name", "phone", "pincode"].sort(),
    );
  });

  it("requires an email for the invoice and the reminder", () => {
    expect(guestDetailsProblems({ ...details, email: "" })).toEqual(["email"]);
    expect(guestDetailsProblems({ ...details, email: "not-an-email" })).toEqual(["email"]);
    const { email: _omit, ...withoutEmail } = details;
    void _omit;
    expect(guestDetailsProblems(withoutEmail)).toEqual(["email"]);
  });
});

describe("pincode check before payment", () => {
  const courier = new MockCourier({ store: new InMemoryShipmentStore(), siteUrl: "http://localhost:3000", stepMinutes: 2 });
  const now = new Date("2026-12-24T10:00:00+05:30");

  it("gives a delivery date range for a serviceable pincode", async () => {
    expect(await checkPincodeForCheckout("204101", courier, now)).toEqual({
      status: "ok",
      pincode: "204101",
      window: { earliest: "2026-12-26", latest: "2026-12-28" },
      codAvailable: true,
    });
  });

  it("tells the shopper an unserviceable pincode before they pay", async () => {
    expect(await checkPincodeForCheckout("999999", courier, now)).toEqual({
      status: "unserviceable",
      pincode: "999999",
    });
  });

  it("does not ask the courier about a malformed pincode", async () => {
    expect(await checkPincodeForCheckout("01234", courier, now)).toEqual({ status: "invalid" });
    expect(isValidPincode("012345")).toBe(false);
    expect(isValidPincode("110001")).toBe(true);
  });

  it("counts days on the Indian calendar", () => {
    // 11:30 pm on 31 Dec in India is already 1 Jan in no other sense: still 31 Dec.
    expect(deliveryWindow(1, new Date("2026-12-31T18:00:00Z"))).toEqual({
      earliest: "2027-01-01",
      latest: "2027-01-03",
    });
    // 00:30 on 1 Jan in India is 31 Dec in UTC: the Indian date wins.
    expect(deliveryWindow(0, new Date("2026-12-31T19:00:00Z")).earliest).toBe("2027-01-01");
  });
});
