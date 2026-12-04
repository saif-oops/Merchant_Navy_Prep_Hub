import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { Container, PageHero, panel } from "@/components/ui/primitives";
import { POLICIES_UPDATED, type PolicyBlock, type PolicySlug, policies } from "@/lib/policies";
import { mailtoHref, site, telHref } from "@/lib/site";

export function policyMetadata(slug: PolicySlug): Metadata {
  const { title, description } = policies[slug];
  return { title, description };
}

function Block({ block }: { block: PolicyBlock }) {
  if (typeof block === "string") return <p>{block}</p>;
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-brand">
      {block.list.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

const related: { slug: PolicySlug; href: string }[] = [
  { slug: "privacy", href: "/privacy" },
  { slug: "terms", href: "/terms" },
  { slug: "refund-policy", href: "/refund-policy" },
  { slug: "shipping-policy", href: "/shipping-policy" },
  { slug: "disclaimer", href: "/disclaimer" },
  { slug: "grievance", href: "/grievance" },
];

export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const policy = policies[slug];
  const { email, phone } = site.contact;
  return (
    <>
      <PageHero title={policy.title} intro={policy.description}>
        <p className="mt-4 text-sm text-ink-muted">Last updated: {POLICIES_UPDATED}</p>
      </PageHero>
      <Container className="grid gap-10 py-16 lg:grid-cols-[1fr_280px] lg:items-start">
        <article className="max-w-3xl space-y-10">
          {policy.sections.map((section, n) => (
            <section key={section.heading} aria-labelledby={`${slug}-s${n}`}>
              <h2 id={`${slug}-s${n}`} className="font-display text-xl font-semibold text-ink sm:text-2xl">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3 text-base leading-relaxed text-ink-muted">
                {section.body.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </div>
            </section>
          ))}
        </article>

        <aside className="space-y-6 lg:sticky lg:top-32">
          {(email || phone) && (
            <div className={`${panel} p-6`}>
              <h2 className="font-display text-lg font-semibold text-ink">Questions about this policy?</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {email && (
                  <li>
                    <a href={mailtoHref(email)} className="flex items-center gap-2 font-semibold text-brand hover:underline">
                      <Mail className="size-4" aria-hidden /> {email}
                    </a>
                  </li>
                )}
                {phone && (
                  <li>
                    <a href={telHref(phone)} className="flex items-center gap-2 font-semibold text-brand hover:underline">
                      <Phone className="size-4" aria-hidden /> {phone}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
          <nav aria-label="Other policies" className="px-1">
            <h2 className="text-sm font-semibold text-ink">Other policies</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {related
                .filter((r) => r.slug !== slug)
                .map((r) => (
                  <li key={r.slug}>
                    <Link href={r.href} className="text-ink-muted hover:text-brand hover:underline">
                      {policies[r.slug].title}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
        </aside>
      </Container>
    </>
  );
}
