import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PostCard } from "@/components/cards/cards";
import { Container, LogoPlate, PageHero, SectionIntro } from "@/components/ui/primitives";
import { getCourses, getExamBrands, getPosts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Guidance",
  description: "Merchant Navy courses, IMU-CET and sponsorship company guides for aspirants and parents.",
};

function GuideLink({ href, title, text, logo }: { href: string; title: string; text?: string; logo?: string | null }) {
  return (
    <Link
      href={href}
      className="group flex h-full items-start justify-between gap-3 glass glass-tint lift rounded-3xl p-6"
    >
      <span>
        {logo && <LogoPlate src={logo} alt={`${title} logo`} size="md" className="mb-4" />}
        <span className="block font-display text-lg font-semibold text-ink">{title}</span>
        {text && <span className="mt-1.5 block text-sm leading-relaxed text-ink-muted">{text}</span>}
      </span>
      <ArrowUpRight className="size-5 shrink-0 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

export default async function GuidancePage() {
  const [courses, brands, posts] = await Promise.all([getCourses(), getExamBrands(), getPosts()]);
  return (
    <>
      <PageHero
        title="Find your route to sea"
        intro="Courses, entrance exams and sponsorship companies explained for students and parents."
      />
      <Container className="space-y-20 py-16">
        <section aria-labelledby="courses-title">
          <SectionIntro id="courses-title" title="Four ways in" align="left" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((c) => (
              <GuideLink key={c.slug} href={`/courses/${c.slug}`} title={c.shortName} text={c.summary} />
            ))}
          </div>
        </section>

        <section aria-labelledby="exams-title">
          <SectionIntro id="exams-title" title="Entrance exam and sponsorship tests" align="left" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brands.map((b) =>
              b.slug === "imu-cet" ? (
                <GuideLink key={b.slug} href="/exams/imu-cet" title={b.name} text="Indian Maritime University Common Entrance Test" logo={b.logo} />
              ) : (
                <GuideLink key={b.slug} href={`/sponsorship/${b.slug}`} title={b.name} text="Sponsorship selection" logo={b.logo} />
              ),
            )}
          </div>
        </section>

        <section aria-labelledby="articles-title">
          <SectionIntro
            id="articles-title"
            title="Articles"
            align="left"
            action={{ label: "All articles", href: "/blog" }}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}
