import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scrypt } from "node:crypto";
import { NextRequest } from "next/server";

// In-memory stand-ins for the database pieces the auth routes use.
const findOne = vi.fn();
const issueCode = vi.fn();
vi.mock("@/lib/server/db", () => ({
  getDb: async () => ({ students: { findOne, findOneAndUpdate: vi.fn() } }),
}));
vi.mock("@/lib/server/rate-limit", () => ({
  reserve: async (key: string) => ({ key, id: "x" }),
  release: async () => {},
  clearLimit: async () => {},
}));
vi.mock("@/lib/server/email-code", () => ({
  codeSetup: () => ({ testMode: false }),
  issueCode: (...args: unknown[]) => issueCode(...args),
  checkCode: vi.fn(),
  CODE_ERRORS: {},
}));
vi.mock("@/lib/server/session", () => ({ createSession: vi.fn(), roleFor: () => "student", toProfile: vi.fn() }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));

import { POST as forgot } from "@/app/api/auth/password/forgot/route";
import { POST as login } from "@/app/api/auth/login/route";
import { ipConfigRefusal, loginLimitKeys } from "../auth-routes";
import { hashPassword, needsRehash, verifyPassword } from "../password";
import { turnstilePasses } from "../turnstile";

const post = (url: string, body: unknown, ip = "203.0.113.7") =>
  new NextRequest(`http://localhost${url}`, { method: "POST", body: JSON.stringify(body), headers: { "x-real-ip": ip } });

beforeEach(() => {
  vi.stubEnv("SITE_MODE", "preview");
  vi.stubEnv("TRUSTED_IP_HEADER", "x-real-ip");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  findOne.mockReset();
  issueCode.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("login limits", () => {
  it("count wrong tries per network + account, so another network can still log in", () => {
    const a = loginLimitKeys("203.0.113.7", "acc1");
    const b = loginLimitKeys("198.51.100.2", "acc1");
    expect(a.pair).not.toBe(b.pair);
    expect(a.account).toBe(b.account);
  });
});

describe("live site needs TRUSTED_IP_HEADER", () => {
  it("refuses with 503 on live without it", async () => {
    vi.stubEnv("SITE_MODE", "live");
    vi.stubEnv("TRUSTED_IP_HEADER", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = ipConfigRefusal("Login");
    expect(res?.status).toBe(503);
    expect((await res!.json()).error).toMatch(/Login is not available right now/);
    expect((await login(post("/api/auth/login", { id: "9876543210", password: "x" }))).status).toBe(503);
  });
  it("allows it on live with the header, and in preview without it", () => {
    vi.stubEnv("SITE_MODE", "live");
    expect(ipConfigRefusal()).toBeNull();
    vi.stubEnv("SITE_MODE", "preview");
    vi.stubEnv("TRUSTED_IP_HEADER", "");
    expect(ipConfigRefusal()).toBeNull();
  });
});

describe("turnstile without a secret", () => {
  it("passes in preview but fails closed on live", async () => {
    expect(await turnstilePasses("", null)).toBe(true);
    vi.stubEnv("SITE_MODE", "live");
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await turnstilePasses("token", null)).toBe(false);
    expect(err).toHaveBeenCalled();
  });
});

describe("no account enumeration", () => {
  it("forgot password answers the same with and without an account, and only sends for a real one", async () => {
    findOne.mockResolvedValueOnce(null);
    const none = await forgot(post("/api/auth/password/forgot", { id: "9876543210" }));
    findOne.mockResolvedValueOnce({ email: "student@example.com" });
    const some = await forgot(post("/api/auth/password/forgot", { id: "9876543211" }));
    expect(none.status).toBe(200);
    expect(some.status).toBe(200);
    expect(await none.json()).toEqual(await some.json());
    expect(issueCode).toHaveBeenCalledTimes(1);
    expect(issueCode).toHaveBeenCalledWith("student@example.com", "reset");
  });

  it("login gives one message for no account, no password and a wrong password", async () => {
    const hash = await hashPassword("Right-Pass-1");
    const bodies = [];
    for (const student of [null, { _id: "a", phone: "9876543210" }, { _id: "b", phone: "9876543210", passwordHash: hash }]) {
      findOne.mockResolvedValueOnce(student);
      const res = await login(post("/api/auth/login", { id: "9876543210", password: "Wrong-Pass-1" }));
      expect(res.status).toBe(400);
      bodies.push(await res.json());
    }
    expect(bodies[0]).toEqual(bodies[1]);
    expect(bodies[1]).toEqual(bodies[2]);
    expect(bodies[0].error).toMatch(/Forgot password/);
  }, 30_000);
});

describe("scrypt parameters", () => {
  it("makes new hashes with N=2^17 and still verifies older N=2^14 hashes", async () => {
    const hash = await hashPassword("Sea-Legs-2027");
    expect(hash.split("$").slice(1, 4)).toEqual(["131072", "8", "1"]);
    expect(needsRehash(hash)).toBe(false);

    const salt = Buffer.from("0123456789abcdef");
    const key = await new Promise<Buffer>((resolve, reject) =>
      scrypt("Sea-Legs-2027", salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? reject(e) : resolve(k))),
    );
    const old = ["scrypt", 16384, 8, 1, salt.toString("base64url"), key.toString("base64url")].join("$");
    expect(await verifyPassword("Sea-Legs-2027", old)).toBe(true);
    expect(await verifyPassword("sea-legs-2027", old)).toBe(false);
    expect(needsRehash(old)).toBe(true);
  }, 30_000);
  it("refuses a damaged hash that asks for too much memory", async () => {
    expect(await verifyPassword("x", `scrypt$${2 ** 24}$8$1$AAAA$AAAA`)).toBe(false);
  });
});
