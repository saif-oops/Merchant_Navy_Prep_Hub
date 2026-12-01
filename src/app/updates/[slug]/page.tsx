import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumb, Container, ContentStatusPill, Fact, Notice, PageHero, Pill, panel } from "@/components/ui/primitives";
import { getUpdate, getUpdates } from "@/lib/data";
import { formatDate } from "@/lib/format";

export async function generateStaticParams() {
  return (await getUpdates()).map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: PageProps<"/updates/[slug]">): Promise<Metadata> {
  const update = await getUpdate((await params).slug);
  return update ? { title: update.title, description: update.summary } : {};
}

export default async function UpdatePage({ params }: PageProps<"/updates/[slug]">) {
  const update = await getUpdate((await params).slug);
  if (!update) notFound();

  return (
    <>
      <PageHero title={update.title}>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Pill>{update.category}</Pill>
          <ContentStatusPill status={update.status} />
        </div>
        <Breadcrumb items={[{ label: "Updates", href: "/updates" }, { label: update.title }]} />
      </PageHero>

      <Container className="grid gap-10 py-16 lg:grid-cols-[1fr_340px]">
        <article className="max-w-prose space-y-5 text-base leading-relaxed text-ink-muted">
          <p className="text-lg text-ink">{update.summary}</p>
          {update.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {update.status !== "verified" && (
            <Notice title="Not yet verified">
              <p>This is sample content. It will be replaced with details checked against the official notice.</p>
            </Notice>
          )}
        </article>

        <aside aria-label="Source" className={`${panel} h-fit p-6`}>
          <dl>
            <Fact label="Official source" value={update.sourceLabel ?? "To be added"} />
            <Fact label="Last checked" value={update.verifiedOn ? formatDate(update.verifiedOn) : "Not yet checked"} />
            <Fact label="Valid until" value={update.validUntil ? formatDate(update.validUntil) : "—"} />
          </dl>
          {update.sourceUrl && (
            <a
              href={update.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand hover:underline"
            >
              Open official website <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
          <ButtonLink href="/mock-tests" size="sm" className="mt-6 w-full">
            Take a free mock test
          </ButtonLink>
        </aside>
      </Container>
    </>
  );
}
