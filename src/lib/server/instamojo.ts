import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Instamojo Payments API v2.
 * - OAuth2 "client credentials": client ID + secret → a bearer token (cached until it expires).
 * - POST /v2/payment_requests/ makes a payment page (longurl) for one order.
 * - GET /v2/payment_requests/{id}/ tells us whether it was paid (status "Completed").
 * - The webhook is a form POST signed with the account's private salt (field "mac", HMAC-SHA1).
 * Test mode uses the sandbox at test.instamojo.com with sandbox keys; nothing is charged.
 */

export interface InstamojoKeys {
  /**
   * "v1": the older API with the Private API Key + Private Auth Token (INSTAMOJO_API_KEY, INSTAMOJO_AUTH_TOKEN).
   * "v2": OAuth with Client ID + Client Secret. v1 is used when its keys are set.
   */
  api: "v1" | "v2";
  clientId: string;
  clientSecret: string;
  /** Private salt, for checking webhooks. Optional: without it only the return page confirms payments. */
  salt: string | null;
  /** true = sandbox (test.instamojo.com). Set INSTAMOJO_MODE=live for real payments. */
  test: boolean;
}

export function instamojoKeys(): InstamojoKeys | null {
  const apiKey = process.env.INSTAMOJO_API_KEY?.trim();
  const authToken = process.env.INSTAMOJO_AUTH_TOKEN?.trim();
  const clientId = process.env.INSTAMOJO_CLIENT_ID?.trim();
  const clientSecret = process.env.INSTAMOJO_CLIENT_SECRET?.trim();
  const v1 = Boolean(apiKey && authToken);
  if (!v1 && !(clientId && clientSecret)) return null;
  return {
    api: v1 ? "v1" : "v2",
    // For v1 the same two slots carry the API key and auth token.
    clientId: (v1 ? apiKey : clientId) as string,
    clientSecret: (v1 ? authToken : clientSecret) as string,
    clientSecret,
    salt: process.env.INSTAMOJO_PRIVATE_SALT?.trim() || null,
    test: process.env.INSTAMOJO_MODE?.trim().toLowerCase() !== "live",
  };
}

const apiBase = (k: InstamojoKeys) => (k.test ? "https://test.instamojo.com" : "https://api.instamojo.com");
const authUrl = (k: InstamojoKeys) => (k.test ? "https://test.instamojo.com/oauth2/token/" : "https://www.instamojo.com/oauth2/token/");

/** "fetch failed" hides the real reason (DNS, timeout, certificate) in err.cause; show it. */
function netReason(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const cause = err.cause as { code?: string; message?: string } | undefined;
  return cause ? `${err.message} (${cause.code ?? ""} ${cause.message ?? ""})`.replace(/\s+\)/, ")") : err.message;
}

export class InstamojoError extends Error {
  constructor(
    message: string,
    readonly kind: "auth" | "request" | "network",
  ) {
    super(message);
  }
}

/** One token per client ID, reused until a minute before it expires. */
const tokenCache = new Map<string, { token: string; until: number }>();

async function accessToken(k: InstamojoKeys): Promise<string> {
  const cached = tokenCache.get(`${k.test}:${k.clientId}`);
  if (cached && cached.until > Date.now()) return cached.token;
  let res: Response;
  try {
    res = await fetch(authUrl(k), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: k.clientId, client_secret: k.clientSecret }),
      cache: "no-store",
    });
  } catch (err) {
    throw new InstamojoError(`token request failed: ${netReason(err)}`, "network");
  }
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
  if (!res.ok || !body.access_token) throw new InstamojoError(`token refused (${res.status})`, "auth");
  tokenCache.set(`${k.test}:${k.clientId}`, { token: body.access_token, until: Date.now() + Math.max(60, (body.expires_in ?? 3600) - 60) * 1000 });
  return body.access_token;
}

/** v1.1 paths: /api/1.1/payment-requests/… (hyphen); v2: /v2/payment_requests/… */
function pathFor(k: InstamojoKeys, id?: string): string {
  if (k.api === "v1") return id ? `/api/1.1/payment-requests/${id}/` : "/api/1.1/payment-requests/";
  return id ? `/v2/payment_requests/${id}/` : "/v2/payment_requests/";
}

const v1Base = (k: InstamojoKeys) => (k.test ? "https://test.instamojo.com" : "https://www.instamojo.com");

async function call<T>(k: InstamojoKeys, path: string, init?: { form?: Record<string, string> }): Promise<T> {
  const auth: Record<string, string> =
    k.api === "v1" ? { "X-Api-Key": k.clientId, "X-Auth-Token": k.clientSecret } : { Authorization: `Bearer ${await accessToken(k)}` };
  let res: Response;
  try {
    res = await fetch(`${k.api === "v1" ? v1Base(k) : apiBase(k)}${path}`, {
      method: init?.form ? "POST" : "GET",
      headers: {
        ...auth,
        ...(init?.form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      },
      body: init?.form ? new URLSearchParams(init.form) : undefined,
      cache: "no-store",
    });
  } catch (err) {
    throw new InstamojoError(`request failed: ${netReason(err)}`, "network");
  }
  const body = (await res.json().catch(() => ({}))) as T & { message?: unknown };
  if (res.status === 401) {
    if (k.api === "v1") throw new InstamojoError("API key / auth token not accepted", "auth");
    tokenCache.delete(`${k.test}:${k.clientId}`);
    throw new InstamojoError("token not accepted", "auth");
  }
  if (!res.ok) throw new InstamojoError(`${path} → ${res.status} ${JSON.stringify(body).slice(0, 300)}`, "request");
  return body;
}

export interface InstamojoPaymentRequest {
  id: string;
  /** "Pending", "Completed", "Failed" or "Expired". */
  status: string;
  /** Rupees as text, e.g. "444.00". */
  amount: string;
  /** The payment page to send the student to. */
  longurl: string;
}

/** v2 answers either with the object itself or wrapped in { payment_request }. */
const unwrap = (b: InstamojoPaymentRequest | { payment_request?: InstamojoPaymentRequest }) =>
  ("payment_request" in b && b.payment_request ? b.payment_request : b) as InstamojoPaymentRequest;

export async function createPaymentRequest(
  k: InstamojoKeys,
  input: { amountPaise: number; purpose: string; buyerName: string; email: string; phone: string; redirectUrl: string; webhookUrl: string | null },
): Promise<InstamojoPaymentRequest> {
  const form: Record<string, string> = {
    amount: (input.amountPaise / 100).toFixed(2),
    purpose: input.purpose.slice(0, 30),
    buyer_name: input.buyerName.slice(0, 100),
    email: input.email,
    phone: input.phone,
    redirect_url: input.redirectUrl,
    send_email: "false",
    send_sms: "false",
    allow_repeated_payments: "false",
  };
  if (input.webhookUrl) form.webhook = input.webhookUrl;
  return unwrap(await call(k, pathFor(k), { form }));
}

export async function getPaymentRequest(k: InstamojoKeys, id: string): Promise<InstamojoPaymentRequest> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) throw new InstamojoError("bad payment request id", "request");
  return unwrap(await call(k, pathFor(k, id)));
}

/** Rupee text from Instamojo ("444.00") as paise, without floating-point surprises. */
export function rupeesToPaise(amount: string | number | null | undefined): number {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount ?? "").trim());
  if (!m) return NaN;
  return Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
}

/**
 * Webhook check: every field except "mac", sorted by key (case-insensitive), values joined with "|",
 * HMAC-SHA1 with the private salt. Compared in constant time.
 */
export function webhookMacValid(fields: Record<string, string>, salt: string): boolean {
  const given = fields.mac ?? "";
  const message = Object.keys(fields)
    .filter((key) => key !== "mac")
    // Plain character order (like PHP strcasecmp / Python sorted(key=lower)), not locale order.
    .sort((a, b) => {
      const x = a.toLowerCase();
      const y = b.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    })
    .map((key) => fields[key])
    .join("|");
  const expected = createHmac("sha1", salt).update(message).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(given.toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
