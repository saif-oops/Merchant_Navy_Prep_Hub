import { describe, expect, it } from "vitest";
import { rupeesToPaise, webhookMacValid } from "../instamojo";

// Signed the way Instamojo does it (values sorted by key, case-insensitive, joined with "|", HMAC-SHA1).
const fields = {
  amount: "444.00",
  buyer: "a@b.in",
  buyer_name: "Ravi",
  currency: "INR",
  fees: "8.88",
  payment_id: "MOJO1234",
  payment_request_id: "abc123def456",
  Purpose: "Merchant Navy Prep Hub",
  shorturl: "",
  status: "Credit",
};
const mac = "34e9a8d1016b209f963b8f47fcd33eae33a178a5";

describe("webhookMacValid", () => {
  it("accepts a correctly signed webhook", () => {
    expect(webhookMacValid({ ...fields, mac }, "test-salt")).toBe(true);
    expect(webhookMacValid({ ...fields, mac: mac.toUpperCase() }, "test-salt")).toBe(true);
  });
  it("refuses a changed field, a wrong salt or a missing mac", () => {
    expect(webhookMacValid({ ...fields, amount: "1.00", mac }, "test-salt")).toBe(false);
    expect(webhookMacValid({ ...fields, mac }, "other-salt")).toBe(false);
    expect(webhookMacValid({ ...fields }, "test-salt")).toBe(false);
  });
});

describe("rupeesToPaise", () => {
  it("reads Instamojo amounts exactly", () => {
    expect(rupeesToPaise("444.00")).toBe(44400);
    expect(rupeesToPaise("9.5")).toBe(950);
    expect(rupeesToPaise("1299")).toBe(129900);
    expect(rupeesToPaise("0.29")).toBe(29);
    expect(Number.isNaN(rupeesToPaise("12,00"))).toBe(true);
  });
});
