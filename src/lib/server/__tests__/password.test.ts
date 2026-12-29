import { describe, expect, it } from "vitest";
import { maskEmail, parseLoginId, validatePassword } from "@/lib/auth";
import { hashPassword, temporaryPassword, verifyPassword } from "../password";

// scrypt with N=2^17 takes about half a second per hash, more while other test files run in parallel.
describe("hashPassword / verifyPassword", { timeout: 30_000 }, () => {
  it("accepts the right password and refuses a wrong one", async () => {
    const hash = await hashPassword("Sea-Legs-2027");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("Sea-Legs-2027");
    expect(await verifyPassword("Sea-Legs-2027", hash)).toBe(true);
    expect(await verifyPassword("sea-legs-2027", hash)).toBe(false);
  });
  it("gives a different hash each time (random salt)", async () => {
    expect(await hashPassword("Sea-Legs-2027")).not.toBe(await hashPassword("Sea-Legs-2027"));
  });
  it("refuses when there is no stored hash", async () => {
    expect(await verifyPassword("anything", null)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });
  it("makes readable one-time passwords", () => {
    expect(temporaryPassword()).toMatch(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
  });
});

describe("validatePassword", () => {
  it("needs 8+ characters and refuses easy ones", () => {
    expect(validatePassword("")).toMatch(/Choose/);
    expect(validatePassword("abc123")).toMatch(/at least 8/);
    expect(validatePassword("password123")).toMatch(/too easy/);
    expect(validatePassword("aaaaaaaaa")).toMatch(/too easy/);
    expect(validatePassword("Captain#Deck9")).toBeNull();
  });
  it("refuses the student's own phone number or email name", () => {
    expect(validatePassword("x9876543210", { phone: "98765 43210" })).toMatch(/phone/);
    expect(validatePassword("saifali1", { email: "saifali1@gmail.com" })).toMatch(/email/);
  });
});

describe("parseLoginId / maskEmail", () => {
  it("reads a phone number or an email", () => {
    expect(parseLoginId("+91 98765 43210")).toEqual({ phone: "9876543210" });
    expect(parseLoginId(" Saif@Gmail.com ")).toEqual({ email: "saif@gmail.com" });
    expect(parseLoginId("12345")).toBeNull();
    expect(parseLoginId("not an email")).toBeNull();
  });
  it("masks an email", () => {
    expect(maskEmail("saifali@gmail.com")).toBe("sa*****@gmail.com");
    expect(maskEmail("ab@x.in")).toBe("ab**@x.in");
  });
});
