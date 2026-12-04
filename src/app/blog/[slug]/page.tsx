import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumb, Container, ContentStatusPill, Notice, PageHero } from "@/components/ui/primitives";
import { getPost, getPosts } from "@/lib/data";
import { formatDate } from "@/lib/format";

export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <>
      <PageHero title={post.title} intro={post.excerpt}>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
          <ContentStatusPill status={post.status} />
          {post.author && <span>By {post.author}</span>}
          {post.publishedOn && <span>{formatDate(post.publishedOn)}</span>}
        </div>
        <Breadcrumb items={[{ label: "Blog", href: "/blog" }, { label: post.title }]} />
      </PageHero>
      <Container className="py-16">
        <article className="max-w-prose space-y-5 text-base leading-relaxed text-ink-muted">
          {post.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {post.status !== "verified" && (
            <Notice title="Article in preparation">
              <p>The full article will be provided by the Merchant Navy Prep Hub team before launch.</p>
            </Notice>
          )}
        </article>
        <div className="mt-12 max-w-prose rounded-3xl glass glass-tint p-8">
          <p className="font-display text-2xl font-semibold text-ink">Ready to test yourself?</p>
          <p className="mt-1 text-sm text-ink-muted">Take a free IMU-CET or Anglo-Eastern mock test after registering.</p>
          <ButtonLink href="/mock-tests" className="mt-5">
            Take a free mock test
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
