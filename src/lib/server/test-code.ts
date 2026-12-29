import "server-only";

/**
 * When the fixed test code 123456 (console email and console phone OTP) may be used.
 *
 * It lets anyone log in or reset a password as anyone, so it needs all of:
 * - SITE_MODE=preview and ALLOW_TEST_OTP=true, and
 * - a development server (`next dev`), or, for a production build (`next start`, any hosting),
 *   the extra switch ALLOW_TEST_CODE_ON_PRODUCTION_BUILD=true. That switch is not in .env.example,
 *   so a site deployed from the example settings never accepts the test code.
 *
 * Returns why the test code is refused, or null when it is allowed.
 */
export function testCodeRefusal(): string | null {
  if (process.env.SITE_MODE === "live") return "The test code is never allowed when SITE_MODE=live.";
  if (process.env.SITE_MODE !== "preview") return "The test code needs SITE_MODE=preview to be set explicitly.";
  if (process.env.ALLOW_TEST_OTP !== "true") return "The test code needs ALLOW_TEST_OTP=true to be set explicitly.";
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_TEST_CODE_ON_PRODUCTION_BUILD !== "true") {
    return "The test code is off on production builds. Set ALLOW_TEST_CODE_ON_PRODUCTION_BUILD=true only on your own computer.";
  }
  return null;
}
