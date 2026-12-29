import { afterEach, describe, expect, it, vi } from "vitest";
import { testCodeRefusal } from "../test-code";

afterEach(() => vi.unstubAllEnvs());

function env(values: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(values)) vi.stubEnv(k, v as string);
}

describe("testCodeRefusal", () => {
  const preview = { SITE_MODE: "preview", ALLOW_TEST_OTP: "true" };

  it("allows the test code on a development server in preview", () => {
    env({ ...preview, NODE_ENV: "development" });
    expect(testCodeRefusal()).toBeNull();
  });

  it("refuses it on a production build with the example settings", () => {
    env({ ...preview, NODE_ENV: "production", ALLOW_TEST_CODE_ON_PRODUCTION_BUILD: undefined });
    expect(testCodeRefusal()).toMatch(/production builds/);
  });

  it("allows it on a production build only with the extra switch", () => {
    env({ ...preview, NODE_ENV: "production", ALLOW_TEST_CODE_ON_PRODUCTION_BUILD: "true" });
    expect(testCodeRefusal()).toBeNull();
  });

  it("always refuses it on the live site", () => {
    env({ ...preview, SITE_MODE: "live", NODE_ENV: "development", ALLOW_TEST_CODE_ON_PRODUCTION_BUILD: "true" });
    expect(testCodeRefusal()).toMatch(/live/);
  });

  it("needs ALLOW_TEST_OTP=true", () => {
    env({ SITE_MODE: "preview", ALLOW_TEST_OTP: "false", NODE_ENV: "development" });
    expect(testCodeRefusal()).toMatch(/ALLOW_TEST_OTP/);
  });
});
