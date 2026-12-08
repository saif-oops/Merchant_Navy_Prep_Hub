import { afterEach, describe, expect, it, vi } from "vitest";
import { ObjectId } from "mongodb";
import { isAdminStudent } from "../admin";
import type { StudentDoc } from "../db";
import { sheetText } from "../sheet-sync";

describe("sheetText", () => {
  it("keeps formula-looking values as text", () => {
    expect(sheetText('=HYPERLINK("http://evil","x")@a.in')).toBe(`'=HYPERLINK("http://evil","x")@a.in`);
    expect(sheetText("+1")).toBe("'+1");
    expect(sheetText("-Ab")).toBe("'-Ab");
    expect(sheetText("@x")).toBe("'@x");
  });
  it("leaves normal values alone", () => {
    expect(sheetText("Saif Ali")).toBe("Saif Ali");
    expect(sheetText("name@example.com")).toBe("name@example.com");
  });
});

describe("isAdminStudent", () => {
  const student = (phone: string, role: StudentDoc["role"]): StudentDoc =>
    ({ _id: new ObjectId(), name: "A", phone, email: "a@b.in", course: "dns", role, purchases: [], createdAt: new Date(), lastLoginAt: new Date() }) as StudentDoc;

  afterEach(() => vi.unstubAllEnvs());

  it("needs the stored role and a phone still in ADMIN_PHONES", () => {
    vi.stubEnv("OTP_PROVIDER", "msg91");
    vi.stubEnv("ADMIN_PHONES", "9235109357");
    expect(isAdminStudent(student("9235109357", "admin"))).toBe(true);
    expect(isAdminStudent(student("9235109357", "student"))).toBe(false);
    expect(isAdminStudent(student("9000000101", "admin"))).toBe(false);
    expect(isAdminStudent(null)).toBe(false);
  });

  it("is never admin under the shared test OTP outside next dev", () => {
    vi.stubEnv("OTP_PROVIDER", "console");
    vi.stubEnv("ADMIN_PHONES", "9235109357");
    vi.stubEnv("NODE_ENV", "production");
    expect(isAdminStudent(student("9235109357", "admin"))).toBe(false);
  });

  it("in next dev follows ADMIN_PHONES even for a login saved as student", () => {
    vi.stubEnv("OTP_PROVIDER", "console");
    vi.stubEnv("ADMIN_PHONES", "9235109357");
    vi.stubEnv("NODE_ENV", "development");
    expect(isAdminStudent(student("9235109357", "student"))).toBe(true);
    expect(isAdminStudent(student("9000000101", "admin"))).toBe(false);
  });
});
