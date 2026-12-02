import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";
import { footerNav, site } from "@/lib/site";
import { Logo } from "./SiteHeader";

const socialLabels = { youtube: "YouTube", instagram: "Instagram", telegram: "Telegram" } as const;

export function SiteFooter() {
  const socials = (Object.keys(site.social) as (keyof typeof site.social)[]).filter((k) => site.social[k]);
  const { email, phone, whatsapp, address } = site.contact;
  const contact = [
    email && { icon: Mail, text: email },
    phone && { icon: Phone, text: phone },
    whatsapp && { icon: MessageCircle, text: whatsapp },
    address && { icon: MapPin, text: address },
  ].filter(Boolean) as { icon: typeof Mail; text: string }[];

  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface-2">
      <Container className="pt-16 pb-10">
        <div className="gloss-navy sheen relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[2rem] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="orb absolute -right-10 -bottom-20 size-56 rounded-full opacity-60" aria-hidden />
          <div className="relative">
            <p className="max-w-xl font-display text-2xl font-semibold text-white sm:text-3xl">
              Prepare with our study material. Our IMU-CET book is launching soon.
            </p>
          </div>
          <ButtonLink href="/study-material" variant="white" size="lg" className="relative">
            Explore study material <ArrowUpRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <Link href="/" aria-label={`${site.name} home`} className="inline-block">
              <Logo height={52} />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-muted">
              Study material, our IMU-CET book and guidance for India&apos;s Merchant Navy aspirants.
            </p>
            <div className="mt-4 text-sm text-ink-muted">
              {contact.length > 0 ? (
                <ul className="space-y-1.5">
                  {contact.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-2">
                      <Icon className="size-4 text-brand" aria-hidden />
                      {text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Contact details will be published before launch.</p>
              )}
            </div>
            {socials.length > 0 && (
              <ul className="mt-4 flex gap-4">
                {socials.map((key) => (
                  <li key={key}>
                    <a href={site.social[key] ?? undefined} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink hover:text-brand">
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
                <h2 className="font-display text-sm font-semibold text-ink">{group.title}</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-ink-muted transition-colors hover:text-ink">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <p className="mt-14 max-w-4xl text-xs leading-relaxed text-ink-muted">{site.disclaimer}</p>
        <p className="mt-3 text-xs text-ink-muted">
          © {site.copyrightYear} {site.name}. All rights reserved.
        </p>
      </Container>

      <p
        className="text-sheen pointer-events-none -mb-[0.18em] text-center font-display text-[13vw] leading-none font-bold tracking-tight whitespace-nowrap select-none"
        aria-hidden
      >
        PREP HUB
      </p>
    </footer>
  );
}
