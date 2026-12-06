/**
 * Blocks browser requests that change data (POST, PUT, PATCH, DELETE) when they come from another website.
 * The session cookie is already SameSite=Lax; this is the second lock against cross-site request forgery.
 *
 * Browsers say where a request came from in Sec-Fetch-Site (Safari 16.4+, Chrome, Firefox, Edge).
 * Without it we compare the Origin header with this site's host. Requests with neither header are not
 * from a browser page (curl, a cron job, a payment webhook) and carry no session cookie, so they pass;
 * those routes check their own secret.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface OriginHeaders {
  method: string;
  secFetchSite: string | null;
  origin: string | null;
  /** Host names this site answers on: the Host header, X-Forwarded-Host and NEXT_PUBLIC_SITE_URL. */
  hosts: (string | null | undefined)[];
}

export function isCrossSiteWrite({ method, secFetchSite, origin, hosts }: OriginHeaders): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  // "none" means the person typed the address or used a bookmark; that never sends a POST with a body.
  if (secFetchSite) return secFetchSite !== "same-origin" && secFetchSite !== "none";
  if (!origin) return false;
  if (origin === "null") return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return true;
  }
  const own = hosts
    .flatMap((h) => (h ?? "").split(","))
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return !own.includes(originHost);
}

/** Host part of a URL such as NEXT_PUBLIC_SITE_URL, or null. */
export function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}
