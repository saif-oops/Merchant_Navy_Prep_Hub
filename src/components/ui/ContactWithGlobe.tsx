"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Mail, MessageCircle, Phone, Send, User, Smartphone, Tag } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { WireGlobe } from "@/components/ui/WireGlobe";
import { mailtoHref, telHref } from "@/lib/site";
import { cn } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Contact section                                                     */
/* ------------------------------------------------------------------ */

const TOPICS = ["Login and password", "Problem during a test", "Payments and refunds", "Mock tests and packages", "Complaint", "Something else"];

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
  const [opened, setOpened] = useState(false);

  const links = [
    email && { icon: Mail, label: email, note: "Email us", href: mailtoHref(email) },
    phone && { icon: Phone, label: phone, note: "Call us", href: telHref(phone) },
    whatsapp && { icon: MessageCircle, label: whatsapp, note: "WhatsApp", href: `https://wa.me/${whatsapp.replace(/\D/g, "")}` },
  ].filter(Boolean) as { icon: typeof Mail; label: string; note: string; href: string }[];

  // No server step: the form writes the email for the student and opens their mail app.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const name = get("name");
    const mobile = get("mobile");
    const topic = get("topic");
    const message = get("message");
    if (!name || !message) {
      setError("Please write your name and your message.");
      return;
    }
    if (mobile && !/^[6-9]\d{9}$/.test(mobile.replace(/\D/g, "").slice(-10))) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setError("");
    const subject = `${topic || "Question"} — ${name}`;
    const body = [`Name: ${name}`, mobile && `Registered mobile: ${mobile}`, topic && `Topic: ${topic}`, "", message].filter((l) => l !== "").join("\n");
    const link = document.createElement("a");
    link.href = `${mailtoHref(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    link.click();
    setOpened(true);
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
      <form onSubmit={submit} noValidate className="glass glass-tint flex flex-col gap-5 rounded-3xl p-6 sm:p-8">
        <div>
          <h3 className="font-display text-xl font-semibold text-ink">Send a message</h3>
          <p className="mt-1 text-sm text-ink-muted">Fill this in and it opens your email app with everything written for you.</p>
        </div>
        <div className="h-px bg-linear-to-r from-transparent via-line-strong to-transparent" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cwg-name" label="Full name" icon={<User />}>
            <input id="cwg-name" name="name" autoComplete="name" placeholder="Your name" className={input} required />
          </Field>
          <Field id="cwg-mobile" label="Registered mobile" icon={<Smartphone />}>
            <input id="cwg-mobile" name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" className={input} />
          </Field>
        </div>

        <Field id="cwg-topic" label="Topic" icon={<Tag />}>
          <select id="cwg-topic" name="topic" defaultValue="" className={cn(input, "appearance-none pr-11")}>
            <option value="" disabled>
              Choose a topic
            </option>
            {TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-3 right-4 size-[18px] text-ink-muted/70" aria-hidden />
        </Field>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cwg-message" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Message
          </label>
          <textarea
            id="cwg-message"
            name="message"
            rows={5}
            required
            placeholder="Tell us what happened. For payments, add the product name and payment reference."
            className={cn(input, "h-auto resize-none py-3 pl-4")}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        {opened && !error && (
          <p role="status" className="text-sm text-ink-muted">
            Your email app should open now. If it did not, write to us at <span className="font-semibold text-ink">{email}</span>.
          </p>
        )}

        <button type="submit" disabled={!email} className={buttonClasses("primary", "md", "group w-fit")}>
          <Send className="size-4" aria-hidden />
          Send message
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </button>
      </form>
    </section>
  );
}
