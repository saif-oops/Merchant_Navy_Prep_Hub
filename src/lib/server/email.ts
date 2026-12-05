import "server-only";
import { site } from "@/lib/site";

/**
 * Sends the 6-digit codes for registration and password reset.
 * EMAIL_PROVIDER:
 *  - "gmail":   SMTP through a Gmail account (GMAIL_USER + GMAIL_APP_PASSWORD, an App Password, not the
 *               normal password). Good for a start; Gmail allows roughly 500 messages a day.
 *  - "resend":  Resend's HTTP API (RESEND_API_KEY, EMAIL_FROM on your own domain), for later.
 *  - "console": nothing is sent; the code is always 123456. Needs SITE_MODE=preview and ALLOW_TEST_OTP=true.
 */

export class EmailConfigError extends Error {}

export interface CodeEmail {
  to: string;
  code: string;
  purpose: "register" | "reset";
}

export interface EmailSender {
  /** True when no email is sent and the fixed test code is used. */
  testMode: boolean;
  send(mail: CodeEmail): Promise<void>;
}

function content({ code, purpose }: CodeEmail) {
  const what = purpose === "register" ? "confirm your registration" : "reset your password";
  const subject = `${code} is your ${site.name} code`;
  const text = [
    `Your code to ${what} is: ${code}`,
    "",
    "It works for 10 minutes. If you did not ask for it, you can ignore this email.",
    "",
    `${site.name}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#021e4e;line-height:1.5">
<p>Your code to ${what} is:</p>
<p style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
<p>It works for 10 minutes. If you did not ask for it, you can ignore this email.</p>
<p style="color:#46648a">${site.name}</p></div>`;
  return { subject, text, html };
}

function gmailSender(): EmailSender {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) throw new EmailConfigError("GMAIL_USER and GMAIL_APP_PASSWORD must be set.");
  return {
    testMode: false,
    async send(mail) {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
      const { subject, text, html } = content(mail);
      await transport.sendMail({ from: { name: site.name, address: user }, to: mail.to, subject, text, html });
    },
  };
}

function resendSender(): EmailSender {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!key || !from) throw new EmailConfigError("RESEND_API_KEY and EMAIL_FROM must be set.");
  return {
    testMode: false,
    async send(mail) {
      const { subject, text, html } = content(mail);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: `${site.name} <${from}>`, to: [mail.to], subject, text, html }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`Resend returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
    },
  };
}

function consoleSender(): EmailSender {
  if (process.env.SITE_MODE !== "preview") throw new EmailConfigError('EMAIL_PROVIDER="console" needs SITE_MODE=preview.');
  if (process.env.ALLOW_TEST_OTP !== "true") throw new EmailConfigError('EMAIL_PROVIDER="console" needs ALLOW_TEST_OTP=true.');
  return {
    testMode: true,
    async send(mail) {
      console.log(`[email] (console) ${mail.purpose} code for ${mail.to}: ${mail.code}`);
    },
  };
}

/** True when the fixed test code is in use (the forms show it only then). */
export function isTestEmailActive(): boolean {
  return process.env.EMAIL_PROVIDER === "console";
}

/** The sender chosen by EMAIL_PROVIDER. Throws EmailConfigError if it is misconfigured. */
export function getEmailSender(): EmailSender {
  // Without a trusted client-IP header there is no per-network limit; never run the live site like that.
  if (process.env.SITE_MODE === "live" && !process.env.TRUSTED_IP_HEADER?.trim()) {
    throw new EmailConfigError("SITE_MODE=live needs TRUSTED_IP_HEADER (the hosting platform's client-IP header).");
  }
  switch (process.env.EMAIL_PROVIDER) {
    case "gmail":
      return gmailSender();
    case "resend":
      return resendSender();
    case "console":
      return consoleSender();
    default:
      throw new EmailConfigError('EMAIL_PROVIDER must be "gmail", "resend" or "console".');
  }
}
