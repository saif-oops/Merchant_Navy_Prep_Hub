import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CreditCard, KeyRound, Mail, MonitorCheck, Phone, ShieldAlert } from "lucide-react";
import { Container, PageHero, panel } from "@/components/ui/primitives";
import { ACK_HOURS, RESOLVE_DAYS } from "@/lib/policies";
import { mailtoHref, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${site.name} about mock tests, purchases, refunds or your account by email.`,
};

const topics = [
  {
    icon: KeyRound,
    title: "Login and password",
    text: "Forgot your password and not getting the reset email, or changed your number or email? Tell us your registered mobile number.",
  },
  {
    icon: MonitorCheck,
    title: "Problem during a test",
    text: "Share the test name, the time it happened and a screenshot if you have one.",
  },
  {
    icon: CreditCard,
    title: "Payments and refunds",
    text: "Share the product name and payment reference.",
    link: { href: "/refund-policy", label: "Refund policy" },
  },
  {
    icon: ShieldAlert,
    title: "Complaints",
    text: `We reply within ${ACK_HOURS} hours and resolve complaints within ${RESOLVE_DAYS} days.`,
    link: { href: "/grievance", label: "Grievance redressal" },
  },
];

export default function ContactPage() {
  const { email, phone } = site.contact;
  return (
    <>
      <PageHero
        title="Contact us"
        intro="Questions about mock tests, purchases or your account? Email us and we will help."
      />
      <Container className="space-y-14 py-16">
        <div className={`grid gap-5 ${email && phone ? "md:grid-cols-2" : "max-w-xl"}`}>
          {email && (
            <a href={mailtoHref(email)} className={`${panel} lift group flex items-start gap-5 p-7`}>
              <span className="gloss-brand flex size-12 shrink-0 items-center justify-center rounded-2xl text-white">
                <Mail className="size-6" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-ink-muted">Email us</span>
                <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-brand sm:text-xl">
                  {/* Allow a line break only after the @ on narrow cards. */}
                  {email.split("@")[0]}@<wbr />
                  {email.split("@")[1]}
                </span>
                <span className="mt-2 block text-sm text-ink-muted">Best for refunds, account changes and anything with screenshots.</span>
              </span>
            </a>
          )}
          {phone && (
            <a href={telHref(phone)} className={`${panel} lift group flex items-start gap-5 p-7`}>
              <span className="gloss-brand flex size-12 shrink-0 items-center justify-center rounded-2xl text-white">
                <Phone className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block text-sm text-ink-muted">Call us</span>
                <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-brand sm:text-xl">{phone}</span>
                <span className="mt-2 block text-sm text-ink-muted">For quick questions about tests and packages.</span>
              </span>
            </a>
          )}
        </div>

        <section aria-labelledby="topics-title">
          <h2 id="topics-title" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Help us help you faster
          </h2>
          <p className="mt-2 text-ink-muted">
            Always mention your registered mobile number. Depending on your question, also include:
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {topics.map(({ icon: Icon, title, text, link }) => (
              <article key={title} className={`${panel} flex flex-col p-6`}>
                <Icon className="size-6 text-brand" aria-hidden />
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{text}</p>
                {link && (
                  <Link href={link.href} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    {link.label} <ArrowUpRight className="size-4" aria-hidden />
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}
