import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CreditCard, KeyRound, MonitorCheck, ShieldAlert } from "lucide-react";
import { ContactWithGlobe } from "@/components/ui/ContactWithGlobe";
import { Container, PageHero, panel } from "@/components/ui/primitives";
import { ACK_HOURS, RESOLVE_DAYS } from "@/lib/policies";
import { site } from "@/lib/site";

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
  const { email, phone, whatsapp } = site.contact;
  return (
    <>
      <PageHero
        title="Contact us"
        intro="Questions about mock tests, purchases or your account? Email us and we will help."
      />
      <Container className="space-y-14 py-16">
        <ContactWithGlobe email={email} phone={phone} whatsapp={whatsapp} />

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
