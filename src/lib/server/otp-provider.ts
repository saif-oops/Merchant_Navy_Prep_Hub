import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { OTP_LENGTH, PREVIEW_OTP } from "@/lib/auth";

/** What we store after sending. Never contains the plain code. */
export interface SentOtp {
  codeHash: string | null;
  providerRef: string | null;
}

export interface OtpProvider {
  send(phone: string): Promise<SentOtp>;
  check(phone: string, code: string, sent: SentOtp): Promise<boolean>;
}

/** The provider is not set up (missing keys, or test mode not allowed). Nothing was sent. */
export class OtpConfigError extends Error {}
/** The provider was set up but sending or checking failed. */
export class OtpProviderError extends Error {}

function hashCode(phone: string, code: string): string {
  const secret = process.env.OTP_HASH_SECRET;
  if (!secret) throw new OtpConfigError("OTP_HASH_SECRET is not set.");
  return createHmac("sha256", secret).update(`${phone}:${code}`).digest("hex");
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Providers where this server creates the code and only the provider delivers it. */
function localCodeProvider(deliver: (phone: string, code: string) => Promise<void>, fixed?: string): OtpProvider {
  return {
    async send(phone) {
      const code = fixed ?? String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
      const codeHash = hashCode(phone, code);
      await deliver(phone, code);
      return { codeHash, providerRef: null };
    },
    async check(phone, code, sent) {
      return Boolean(sent.codeHash) && sameHash(hashCode(phone, code), sent.codeHash!);
    },
  };
}

const consoleProvider = (): OtpProvider => {
  // SITE_MODE is a server-only variable read at runtime (NEXT_PUBLIC_* values are baked in at build time).
  const mode = process.env.SITE_MODE;
  if (mode === "live") {
    throw new OtpConfigError('OTP_PROVIDER="console" is never allowed when SITE_MODE=live.');
  }
  if (mode !== "preview") {
    throw new OtpConfigError('OTP_PROVIDER="console" needs SITE_MODE=preview to be set explicitly.');
  }
  if (process.env.ALLOW_TEST_OTP !== "true") {
    throw new OtpConfigError('OTP_PROVIDER="console" needs ALLOW_TEST_OTP=true to be set explicitly.');
  }
  hashCode("0", "0");
  return localCodeProvider(async () => {}, PREVIEW_OTP);
};

/** True when the fixed test code is in use (the login screen shows it only then). */
export function isTestOtpActive(): boolean {
  return process.env.OTP_PROVIDER === "console";
}

const msg91Provider = (): OtpProvider => {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  if (!authKey || !templateId) throw new OtpConfigError("MSG91_AUTH_KEY and MSG91_TEMPLATE_ID must be set.");
  hashCode("0", "0");
  return localCodeProvider(async (phone, code) => {
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", templateId);
    url.searchParams.set("mobile", `91${phone}`);
    url.searchParams.set("otp", code);
    url.searchParams.set("otp_length", String(OTP_LENGTH));
    const res = await fetch(url, {
      method: "POST",
      headers: { authkey: authKey, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
    if (!res.ok || data.type !== "success") throw new OtpProviderError(`MSG91 send failed: ${data.message ?? res.status}`);
  });
};

/* Message Central VerifyNow creates and checks the code itself; we keep only its verificationId. */
const MC_BASE = "https://cpaas.messagecentral.com";
let mcToken: { value: string; at: number } | null = null;

async function mcAuthToken(customerId: string, key: string): Promise<string> {
  if (mcToken && Date.now() - mcToken.at < 6 * 60 * 60 * 1000) return mcToken.value;
  const url = new URL(`${MC_BASE}/auth/v1/authentication/token`);
  url.searchParams.set("customerId", customerId);
  url.searchParams.set("key", key);
  url.searchParams.set("scope", "NEW");
  url.searchParams.set("country", "91");
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  const data = (await res.json().catch(() => ({}))) as { token?: string };
  if (!res.ok || !data.token) throw new OtpProviderError(`Message Central auth failed: ${res.status}`);
  mcToken = { value: data.token, at: Date.now() };
  return data.token;
}

const messageCentralProvider = (): OtpProvider => {
  const customerId = process.env.MC_CUSTOMER_ID;
  const key = process.env.MC_AUTH_KEY;
  if (!customerId || !key) throw new OtpConfigError("MC_CUSTOMER_ID and MC_AUTH_KEY must be set.");

  async function call(path: string, params: Record<string, string>, method: "GET" | "POST") {
    const token = await mcAuthToken(customerId!, key!);
    const url = new URL(`${MC_BASE}${path}`);
    for (const [k, v] of Object.entries({ countryCode: "91", customerId: customerId!, ...params })) url.searchParams.set(k, v);
    const res = await fetch(url, { method, headers: { authToken: token }, signal: AbortSignal.timeout(10_000) });
    if (res.status === 401 || res.status === 403) mcToken = null;
    const body = (await res.json().catch(() => ({}))) as {
      responseCode?: number;
      message?: string;
      data?: { verificationId?: string | number; verificationStatus?: string };
    };
    return { res, body };
  }

  return {
    async send(phone) {
      const { res, body } = await call(
        "/verification/v3/send",
        { flowType: "SMS", mobileNumber: phone, otpLength: String(OTP_LENGTH) },
        "POST",
      );
      const id = body.data?.verificationId;
      if (!res.ok || !id) throw new OtpProviderError(`Message Central send failed: ${body.message ?? res.status}`);
      return { codeHash: null, providerRef: String(id) };
    },
    async check(phone, code, sent) {
      if (!sent.providerRef) return false;
      const { body } = await call(
        "/verification/v3/validateOtp",
        { mobileNumber: phone, verificationId: sent.providerRef, code },
        "GET",
      );
      return body.data?.verificationStatus === "VERIFICATION_COMPLETED";
    },
  };
};

/** The provider chosen by env OTP_PROVIDER. Throws if it is misconfigured. */
export function getOtpProvider(): OtpProvider {
  // Without a trusted client-IP header there is no per-network limit, so codes could be guessed across many
  // numbers at once and SMS spent freely. Never run the live site like that.
  if (process.env.SITE_MODE === "live" && !process.env.TRUSTED_IP_HEADER?.trim()) {
    throw new OtpConfigError("SITE_MODE=live needs TRUSTED_IP_HEADER (the hosting platform's client-IP header).");
  }
  switch (process.env.OTP_PROVIDER) {
    case "console":
      return consoleProvider();
    case "messagecentral":
      return messageCentralProvider();
    case "msg91":
      return msg91Provider();
    default:
      throw new OtpConfigError('OTP_PROVIDER must be "console", "messagecentral" or "msg91".');
  }
}
