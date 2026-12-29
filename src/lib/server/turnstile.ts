import "server-only";

/**
 * Cloudflare Turnstile check for Register and Forgot password, so bots cannot make the site send emails.
 * Off in preview/development when TURNSTILE_SECRET_KEY is not set (then the form shows no widget either, as
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is empty). On the live site (SITE_MODE=live) it is required: without the
 * secret every check fails. Cloudflare's test keys always pass on a developer's computer.
 */
export async function turnstilePasses(token: string, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    if (process.env.SITE_MODE !== "live") return true;
    console.error("[turnstile] refused: SITE_MODE=live needs TURNSTILE_SECRET_KEY (and NEXT_PUBLIC_TURNSTILE_SITE_KEY).");
    return false;
  }
  if (!token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.warn("[turnstile] refused:", data["error-codes"]?.join(", ") ?? res.status);
    return data.success === true;
  } catch (err) {
    console.error("[turnstile] check failed", err);
    return false;
  }
}
