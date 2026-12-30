import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { WireGlobe } from "@/components/ui/WireGlobe";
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
      {/* The banner sits on the seam: the wrapper has no padding, so its 50% line is the banner's middle. */}
      <div className="relative z-10 mt-12 bg-[linear-gradient(180deg,transparent_50%,#c3d8ea_50%)] sm:mt-16">
        <Container>
          <div className="gloss-navy sheen relative mx-auto flex max-w-5xl flex-col items-start justify-between gap-5 overflow-hidden rounded-[1.75rem] px-7 py-7 shadow-[0_28px_60px_-24px_rgb(2_30_78/0.55)] sm:flex-row sm:items-center sm:px-10 sm:py-8">
            <WireGlobe tone="dark" interactive={false} speed={0.08} className="absolute -right-12 -bottom-28 size-60 opacity-80" />
            <p className="relative font-display text-2xl leading-snug font-semibold text-white sm:text-[1.75rem]">
              Practice with our Test Series.
              <br />
              Our IMU-CET book is coming soon.
            </p>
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
