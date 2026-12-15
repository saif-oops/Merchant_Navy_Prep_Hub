import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Globe } from "@/components/ui/Globe";
import { Container } from "@/components/ui/primitives";
import { footerNav, mailtoHref, site, telHref } from "@/lib/site";
import { Logo } from "./SiteHeader";

const socialLabels = {
  youtube: "YouTube",
  instagram: "Instagram",
  telegram: "Telegram",
} as const;

const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Refunds", href: "/refund-policy" },
  { label: "Disclaimer", href: "/disclaimer" },
];

export function SiteFooter() {
  const socials = (
    Object.keys(site.social) as (keyof typeof site.social)[]
  ).filter((k) => site.social[k]);
  const { email, phone, whatsapp } = site.contact;
  const contact = [
    email && {
      icon: Mail,
      label: "Email",
      text: email,
      href: mailtoHref(email),
    },
    phone && { icon: Phone, label: "Call", text: phone, href: telHref(phone) },
    whatsapp && {
      icon: MessageCircle,
      label: "WhatsApp",
      text: whatsapp,
      href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`,
    },
  ].filter(Boolean) as {
    icon: typeof Mail;
    label: string;
    text: string;
    href: string;
  }[];

  return (
    <footer className="relative">
      {/* The banner sits on the seam: its top half over the page, its bottom half over the footer. */}
      <div className="relative z-10 bg-[linear-gradient(180deg,transparent_50%,#c3d8ea_50%)] pt-10 sm:pt-14">
        <Container>
          <div className="gloss-navy sheen relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[2rem] p-8 shadow-[0_28px_60px_-24px_rgb(2_30_78/0.55)] sm:flex-row sm:items-center sm:p-10">
            <Globe
              id="footer-globe"
              className="absolute -right-10 -bottom-20 size-56 opacity-70"
            />
            <div className="relative">
              <p className="max-w-xl font-display text-2xl font-semibold text-white sm:text-3xl">
                Practise with our test series. Study with our IMU-CET book.
              </p>
              <p className="mt-2 max-w-xl text-sm text-ice/80">
                Exam-pattern mock tests for IMU-CET and six sponsorship
                companies, with detailed reports. Our printed IMU-CET book is
                launching soon.
              </p>
            </div>
            <div className="relative flex flex-wrap gap-3">
              <ButtonLink href="/test-series" variant="white" size="lg">
                Test series <ArrowUpRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/books" variant="glass" size="lg">
                IMU-CET book
              </ButtonLink>
            </div>
          </div>
        </Container>
      </div>

      {/* Footer background: a deeper logo-blue tint at the top that lightens towards the bottom. */}
      <div className="relative overflow-hidden bg-[linear-gradient(180deg,#c3d8ea_0%,#dce8f2_38%,#eef4f9_70%,#f8fbfd_100%)]">
        <Container className="pt-14 pb-8">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
            <div>
              <Link
                href="/"
                aria-label={`${site.name} home`}
                className="inline-block"
              >
                <Logo height={52} />
              </Link>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-muted">
                Mock tests, study material, admission updates and guidance for
                India&apos;s Merchant Navy aspirants.
              </p>
              {contact.length > 0 && (
                <ul className="mt-6 space-y-3">
                  {contact.map(({ icon: Icon, label, text, href }) => (
                    <li key={label}>
                      <a
                        href={href}
                        className="group inline-flex items-center gap-3 text-sm"
                      >
                        <span className="flex size-9 items-center justify-center rounded-full bg-white text-brand ring-1 ring-line transition-colors group-hover:bg-brand group-hover:text-white">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span>
                          <span className="block text-xs text-ink-muted">
                            {label}
                          </span>
                          <span className="font-semibold text-ink group-hover:text-brand">
                            {text}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {socials.length > 0 && (
                <ul className="mt-5 flex gap-4">
                  {socials.map((key) => (
                    <li key={key}>
                      <a
                        href={site.social[key] ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-ink hover:text-brand"
                      >
                        {socialLabels[key]}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              {footerNav.map((group) => (
                <nav key={group.title} aria-label={group.title}>
                  <h2 className="font-display text-sm font-semibold tracking-wide text-ink uppercase">
                    {group.title}
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="text-ink-muted transition-colors hover:text-brand"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {site.copyrightYear} {site.name}. All rights reserved.
            </p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {legalLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>

        <p
          className="text-sheen pointer-events-none -mb-[0.18em] text-center font-display text-[13vw] leading-none font-bold tracking-tight whitespace-nowrap select-none"
          aria-hidden
        >
          PREP HUB
        </p>
      </div>
    </footer>
  );
}
