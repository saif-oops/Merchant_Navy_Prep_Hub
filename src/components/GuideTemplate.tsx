import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { BundleCard, FreeTestCard, SeriesCard } from "@/components/cards/cards";
import { SeriesCarousel } from "@/components/cards/SeriesCarousel";
import { ExamPatternCard } from "@/components/ExamPatternCard";
import { Breadcrumb, Container, LogoPlate, Notice, PageHero, SectionIntro, panel } from "@/components/ui/primitives";
import type { ExamPattern, FreeTestView, ProductView } from "@/lib/types";

/** Shared layout for course, exam and sponsorship-company guide pages. */
export function GuideTemplate({
  title,
  intro,
  officialUrl,
  officialLabel,
  logo,
  freeTests = [],
  products = [],
  pattern = null,
  patternName,
  children,
}: {
  title: string;
  intro: string;
  officialUrl?: string | null;
  officialLabel?: string;
  logo?: { src: string; alt: string } | null;
  freeTests?: FreeTestView[];
  products?: ProductView[];
  /** Exam pattern to show, when it is known. */
  pattern?: ExamPattern | null;
  patternName?: string;
  children?: ReactNode;
}) {
  const singles = products.filter((p) => p.kind === "test-series");
  const bundles = products.filter((p) => p.kind === "bundle");

  return (
    <>
      <PageHero title={title} intro={intro}>
        {logo && <LogoPlate src={logo.src} alt={logo.alt} size="lg" className="mt-6" />}
        <Breadcrumb items={[{ label: "Guidance", href: "/guidance" }, { label: title }]} />
      </PageHero>
      <Container className="space-y-16 py-16">
        {pattern && <ExamPatternCard name={patternName ?? title} pattern={pattern} />}
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Notice title="Full guide in preparation">
            <p>
              Eligibility, selection process{pattern ? "" : ", exam pattern"} and important dates will be added here after they
              are checked against official sources.
            </p>
            {children}
          </Notice>
          {officialUrl && (
            <div className={`${panel} p-6`}>
              <p className="text-sm text-ink-muted">Official website</p>
              <a
                href={officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand hover:underline"
              >
                {officialLabel ?? officialUrl} <ExternalLink className="size-4" aria-hidden />
              </a>
            </div>
          )}
        </div>

        {freeTests.length > 0 && (
          <section aria-labelledby="free-title">
            <SectionIntro id="free-title" title="Free mock tests" align="left" />
            <div className="grid gap-4 md:grid-cols-3">
              {freeTests.map((t) => (
                <FreeTestCard key={t.slug} test={t} />
              ))}
            </div>
          </section>
        )}

        {products.length > 0 && (
          <section aria-labelledby="series-title">
            <SectionIntro
              id="series-title"
              title="Mock test series"
              align="left"
              action={{ label: "All test series", href: "/test-series" }}
            />
            {singles.length >= 3 && <SeriesCarousel products={singles} label="Mock test series" className="mb-10" />}
            {singles.length > 0 && singles.length < 3 && (
              <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {singles.map((p) => (
                  <SeriesCard key={p.slug} product={p} />
                ))}
              </div>
            )}
            <div className="space-y-6">
              {bundles.map((b, i) => (
                <BundleCard key={b.slug} product={b} tone={i === 0 ? "brand" : "white"} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
