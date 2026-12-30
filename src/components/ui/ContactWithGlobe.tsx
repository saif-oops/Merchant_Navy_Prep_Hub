"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, AtSign, CheckCircle2, ChevronDown, Loader2, Mail, MessageCircle, Phone, Send, User, Smartphone, Tag } from "lucide-react";
import { Turnstile, turnstileEnabled } from "@/components/auth/Turnstile";
import { buttonClasses } from "@/components/ui/Button";
import { CONTACT_LIMITS, CONTACT_TOPICS } from "@/lib/contact";
import { WireGlobe } from "@/components/ui/WireGlobe";
import { mailtoHref, telHref } from "@/lib/site";
import { cn } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Contact section                                                     */
/* ------------------------------------------------------------------ */

const input =
  "h-11 w-full rounded-xl border border-line bg-white pr-4 pl-11 text-[16px] text-ink shadow-[inset_0_2px_4px_rgb(2_30_78/0.05)] outline-none transition-colors placeholder:text-ink-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/15";

function Field({ id, label, icon, children }: { id: string; label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-3 left-4 text-ink-muted/70 [&>svg]:size-[18px]">{icon}</span>
        {children}
      </div>
    </div>
  );
}

export function ContactWithGlobe({ email, phone, whatsapp }: { email: string | null; phone: string | null; whatsapp: string | null }) {
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  const links = [
    email && { icon: Mail, label: email, note: "Email us", href: mailtoHref(email) },
    phone && { icon: Phone, label: phone, note: "Call us", href: telHref(phone) },
    whatsapp && { icon: MessageCircle, label: whatsapp, note: "WhatsApp", href: `https://wa.me/${whatsapp.replace(/\D/g, "")}` },
  ].filter(Boolean) as { icon: typeof Mail; label: string; note: string; href: string }[];

  // The website sends the message: it is saved for the admin panel and emailed to the site inbox.
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const data = { name: get("name"), email: get("email"), mobile: get("mobile"), topic: get("topic"), message: get("message"), website: get("website") };
    if (!data.name || !data.email || !data.message) return setError("Please write your name, your email and your message.");
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return setError("Please enter a valid email so we can reply.");
    if (data.mobile && !/^[6-9]\d{9}$/.test(data.mobile.replace(/\D/g, "").slice(-10))) return setError("Please enter a valid 10-digit mobile number.");
    if (data.message.length < CONTACT_LIMITS.messageMin) return setError("Please write a little more about your question.");
    if (turnstileEnabled && !captcha) return setError("The security check is still running. Please wait a moment and try again.");

    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, turnstileToken: captcha ?? "" }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) throw new Error(out.error ?? "We could not send your message. Please try again.");
      form.reset();
      setState("sent");
    } catch (err) {
      setError(err instanceof TypeError ? "Could not reach the server. Check your internet and try again." : (err as Error).message);
      setState("idle");
    } finally {
      // A security token works only once.
      setCaptcha(null);
      setCaptchaReset((n) => n + 1);
    }
  }

  return (
    <section aria-labelledby="contact-title" className="grid items-start gap-10 lg:grid-cols-2">
      {/* Left: ways to reach us, with the globe */}
      <div className="flex flex-col gap-6">
        <div>
          <h2 id="contact-title" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Get in touch
          </h2>
          <p className="mt-2 max-w-sm leading-relaxed text-ink-muted">Reach us any way below. We usually reply within one working day.</p>
        </div>

        <ul className="flex flex-col gap-3">
          {links.map(({ icon: Icon, label, note, href }) => (
            <li key={href}>
              <a href={href} className="group flex w-fit items-center gap-3">
                <span className="gloss-brand flex size-10 shrink-0 items-center justify-center rounded-xl text-white transition-transform group-hover:-translate-y-0.5">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-ink-muted">{note}</span>
                  <span className="block font-semibold break-all text-ink transition-colors group-hover:text-brand">{label}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        {/* The lower half fades into the page (a mask, so it works on any background). */}
        <div className="relative h-64 overflow-hidden [mask-image:linear-gradient(to_bottom,black_45%,transparent)] sm:h-72">
          <div className="absolute inset-x-0 top-0 mx-auto w-full max-w-[420px]">
            <WireGlobe className="relative w-full" />
          </div>
        </div>
      </div>

      {/* Right: message form */}
      <form onSubmit={submit} noValidate className="glass glass-tint relative flex flex-col gap-5 rounded-3xl p-6 sm:p-8">
        <div>
          <h3 className="font-display text-xl font-semibold text-ink">Send a message</h3>
          <p className="mt-1 text-sm text-ink-muted">Write to us here and we will reply to your email, usually within one working day.</p>
        </div>
        <div className="h-px bg-linear-to-r from-transparent via-line-strong to-transparent" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cwg-name" label="Full name" icon={<User />}>
            <input id="cwg-name" name="name" autoComplete="name" placeholder="Your name" maxLength={CONTACT_LIMITS.name} className={input} required />
          </Field>
          <Field id="cwg-email" label="Your email" icon={<AtSign />}>
            <input id="cwg-email" name="email" type="email" autoComplete="email" placeholder="We reply here" maxLength={CONTACT_LIMITS.email} className={input} required />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cwg-mobile" label="Registered mobile (optional)" icon={<Smartphone />}>
            <input id="cwg-mobile" name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" className={input} />
          </Field>

        <Field id="cwg-topic" label="Topic" icon={<Tag />}>
          <select id="cwg-topic" name="topic" defaultValue="" className={cn(input, "appearance-none pr-11")}>
            <option value="" disabled>
              Choose a topic
            </option>
            {CONTACT_TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-3 right-4 size-[18px] text-ink-muted/70" aria-hidden />
        </Field>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cwg-message" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Message
          </label>
          <textarea
            id="cwg-message"
            name="message"
            rows={5}
            required
            maxLength={CONTACT_LIMITS.messageMax}
            placeholder="Tell us what happened. For payments, add the product name and payment reference."
            className={cn(input, "h-auto resize-none py-3 pl-4")}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        {state === "sent" && !error && (
          <p role="status" className="flex items-start gap-2 rounded-2xl bg-ice px-4 py-3 text-sm text-ink">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            Thank you, we have your message. We will reply to your email soon.
          </p>
        )}

        {/* Hidden from people; a bot that fills it is ignored. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
        <Turnstile onToken={setCaptcha} resetKey={captchaReset} />

        <button type="submit" disabled={state === "sending"} className={buttonClasses("primary", "md", "group w-fit")}>
          {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          {state === "sending" ? "Sending…" : "Send message"}
          {state !== "sending" && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />}
        </button>
      </form>
    </section>
  );
}
