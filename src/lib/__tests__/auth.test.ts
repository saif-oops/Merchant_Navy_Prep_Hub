import { describe, expect, it } from "vitest";
import { normalisePhone, validateEmail, validateName, validatePhone } from "@/lib/auth";

describe("phone numbers", () => {
  it("strips spaces, dashes and the +91 / 91 prefix", () => {
    expect(normalisePhone("+91 98765 43210")).toBe("9876543210");
    expect(normalisePhone("919876543210")).toBe("9876543210");
    expect(normalisePhone("98765-43210")).toBe("9876543210");
  });

  it("accepts 10-digit Indian mobiles starting 6–9 only", () => {
    expect(validatePhone("9876543210")).toBeNull();
    expect(validatePhone("6000000000")).toBeNull();
    expect(validatePhone("5876543210")).not.toBeNull();
    expect(validatePhone("987654321")).not.toBeNull();
    expect(validatePhone("")).not.toBeNull();
  });
});

describe("names", () => {
  it("accepts real names, including Indian scripts", () => {
    expect(validateName("Saif Khan")).toBeNull();
    expect(validateName("D'Souza")).toBeNull();
    expect(validateName("राहुल शर्मा")).toBeNull();
  });

  it("rejects empty, one-letter, numeric or markup names", () => {
    expect(validateName("")).not.toBeNull();
    expect(validateName("A")).not.toBeNull();
    expect(validateName("12345")).not.toBeNull();
    expect(validateName("<script>")).not.toBeNull();
  });
});

describe("emails", () => {
  it("accepts normal addresses and rejects broken ones", () => {
    expect(validateEmail("merchantnavyprephub@gmail.com")).toBeNull();
    expect(validateEmail("name@example")).not.toBeNull();
    expect(validateEmail("no-at-sign.com")).not.toBeNull();
    expect(validateEmail("a b@c.com")).not.toBeNull();
  });
});
