import { after, NextResponse, type NextRequest } from "next/server";
import { normalisePhone, validateEmail, validateName, validatePhone } from "@/lib/auth";
import { CONTACT_LIMITS, CONTACT_TOPICS } from "@/lib/contact";
import { HOUR, ipConfigRefusal, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { emailContactMessage, saveContactMessage } from "@/lib/server/contact";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { turnstilePasses } from "@/lib/server/turnstile";

/** Contact us form: save the message, then email a copy to the site inbox (after answering the visitor). */
export async function POST(req: NextRequest) {
  const refused = ipConfigRefusal("The contact form");
  if (refused) return refused;
  const body = await readJson(req);

  // Hidden field that people never see: if a bot fills it, pretend it worked and drop it.
  if (str(body.website)) return NextResponse.json({ ok: true, value: { sent: true } });

  const name = str(body.name).trim().replace(/\s+/g, " ");
  const email = str(body.email).trim().toLowerCase();
  const mobileRaw = str(body.mobile).trim();
  const mobile = mobileRaw ? normalisePhone(mobileRaw) : null;
  const topic = CONTACT_TOPICS.find((t) => t === str(body.topic)) ?? "Something else";
  const message = str(body.message).trim();

  const error =
    validateName(name) ??
    validateEmail(email) ??
    (mobile ? validatePhone(mobile) : null) ??
    (message.length < CONTACT_LIMITS.messageMin ? "Please write a little more about your question." : null) ??
    (message.length > CONTACT_LIMITS.messageMax ? `Please keep the message under ${CONTACT_LIMITS.messageMax} characters.` : null) ??
    (name.length > CONTACT_LIMITS.name || email.length > CONTACT_LIMITS.email ? "Your name or email is too long." : null);
  if (error) return fail(error, 400);

  if (!(await turnstilePasses(str(body.turnstileToken), clientIp(req)))) {
    return fail("The security check did not pass. Please wait a moment and try again.", 400, "captcha");
  }

  const limits = await takeLimits([
    { key: ipKey("contact-ip", req), limit: 5, windowMs: HOUR, message: "Too many messages from your network. Please try again in an hour." },
    { key: `contact-email:${email}`, limit: 5, windowMs: 24 * HOUR, message: "You have sent several messages today. We will reply to them soon." },
  ]);
  if ("response" in limits) return limits.response;

  const msg = { name, email, mobile, topic, message };
  const id = await saveContactMessage(msg);
  after(() => emailContactMessage(id, msg));
  return NextResponse.json({ ok: true, value: { sent: true } });
}
