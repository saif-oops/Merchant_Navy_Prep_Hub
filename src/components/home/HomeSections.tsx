import Image from "next/image";
import Link from "next/link";
import { Anchor, ArrowRight, ArrowUpRight, BarChart3, BookOpen, Compass, FileQuestion, Layers, Ship, Waves } from "lucide-react";
import { BundleCard, IconTile } from "@/components/cards/cards";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Framed, LogoPlate, SectionIntro, panel } from "@/components/ui/primitives";
import { cn, formatInr } from "@/lib/format";
import type { Course, FreeTestView, PlannedBook, ProductView } from "@/lib/types";
import { Book3D } from "@/components/books/Book3D";

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function Hero({
  complete,
  firstFreeTest,
  packageCount,
  firstBook,
}: {
  complete: ProductView;
  firstFreeTest: FreeTestView;
  packageCount: number;
  firstBook: PlannedBook;
}) {
  return (
    <section aria-labelledby="hero-title" className="bg-mesh relative overflow-hidden">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <Container className="relative grid items-center gap-8 pt-32 pb-12 sm:pt-36 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pb-16">
        <div className="text-center lg:text-left">
          <h1
            id="hero-title"
            className="animate-rise mx-auto max-w-[15ch] font-display text-[2.55rem] leading-[1.03] font-bold tracking-[-0.035em] text-ink sm:text-[3.6rem] lg:mx-0 lg:text-[4.1rem]"
          >
            Prepare For The Exams That Take You Out To <Framed>Sea</Framed>
          </h1>
          <p className="animate-rise mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed font-medium text-ink/80 sm:text-lg lg:mx-0">
            Test series, free mock tests and study material for IMU-CET and six sponsorship companies, with our printed
            books coming soon.
          </p>
          <div className="animate-rise mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <ButtonLink href="/study-material" size="lg">
              Explore study material <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/books" variant="glass" size="lg">
              <BookOpen className="size-4 text-brand" aria-hidden />
              Books · coming soon
            </ButtonLink>
          </div>
          <Link
            href="/mock-tests"
            className="animate-rise group mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:text-steel"
          >
            Or start with a free mock test
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>

        <HeroScene complete={complete} firstFreeTest={firstFreeTest} packageCount={packageCount} firstBook={firstBook} />
      </Container>
    </section>
  );
}

/**
 * Decorative 3D composition: a glossy sphere, the logo badge as a tilted coin,
 * and three floating glass cards (free mock test, performance analytics, package
 * price). Sizes are set in em, so the whole scene scales down on phones.
 * The analytics chart is labelled as a sample.
 */
function HeroScene({
  complete,
  firstFreeTest,
  packageCount,
  firstBook,
}: {
  complete: ProductView;
  firstFreeTest: FreeTestView;
  packageCount: number;
  firstBook: PlannedBook;
}) {
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[340px] text-[10px] [perspective:1400px] sm:max-w-[500px] sm:text-[13px] lg:max-w-[540px] lg:text-[14px]"
      aria-hidden
    >
      <div className="absolute inset-[2%] rounded-full border border-brand/15" />
      <div className="absolute inset-[14%] rounded-full border border-dashed border-steel/20" />

      <div className="animate-float-slow absolute inset-[18%]">
        <div className="orb size-full rounded-full" />
      </div>

      {/* Badge coin */}
      <div className="animate-float absolute top-[24%] left-[29%] w-[42%]">
        <div
          className="relative aspect-square rounded-full bg-white p-[3%] shadow-[0_30px_60px_-20px_rgb(2_30_78/0.6),inset_0_-6px_12px_rgb(2_30_78/0.15)] ring-4 ring-white/80"
          style={{ transform: "rotateY(-18deg) rotateX(10deg)" }}
        >
          <div className="relative size-full overflow-hidden rounded-full">
            <Image src="/brand/badge.png" alt="" fill sizes="240px" className="object-cover" priority />
            <div className="absolute inset-0 rounded-full bg-[linear-gradient(140deg,rgb(255_255_255/0.75)_0%,rgb(255_255_255/0)_38%,rgb(255_255_255/0)_70%,rgb(114_166_203/0.25)_100%)]" />
          </div>
        </div>
      </div>

      {/* Card: study material */}
      <div className="animate-float absolute top-[1%] left-0 hidden w-[46%] [animation-delay:-3s] sm:block">
        <div className="glass rounded-[1.2em] p-[1em]" style={{ transform: "rotateY(16deg) rotateX(6deg) translateZ(30px)" }}>
          <div className="flex items-center gap-[0.8em]">
            <IconTile icon={<Layers className="size-[1.3em]" />} className="size-[2.8em] rounded-[0.8em]" />
            <div className="min-w-0">
              <p className="text-[0.85em] font-semibold text-brand">Study material</p>
              <p className="font-display text-[1.05em] font-semibold text-ink">{packageCount} packages</p>
            </div>
          </div>
        </div>
      </div>

      {/* Card: free mock test */}
      <div className="animate-float absolute top-[14%] right-0 w-[56%] [animation-delay:-2s] sm:top-[16%] sm:w-[52%]">
        <div className="glass rounded-[1.2em] p-[1.1em]" style={{ transform: "rotateY(-16deg) rotateX(6deg) translateZ(40px)" }}>
          <div className="flex items-center gap-[0.9em]">
            {firstFreeTest.logo ? (
              <span className="relative flex size-[3em] shrink-0 items-center justify-center rounded-[0.8em] bg-white p-[0.3em] ring-1 ring-line">
                <span className="relative size-full">
                  <Image src={firstFreeTest.logo} alt="" fill sizes="48px" className="object-contain" />
                </span>
              </span>
            ) : (
              <IconTile icon={<FileQuestion className="size-[1.4em]" />} className="size-[3em] rounded-[0.8em]" />
            )}
            <div className="min-w-0">
              <p className="text-[0.85em] font-semibold text-brand">Free mock test</p>
              <p className="truncate font-display text-[1.05em] font-semibold text-ink">{firstFreeTest.title}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Card: performance analytics (sample) */}
      <div className="animate-float absolute bottom-[20%] left-0 hidden w-[48%] [animation-delay:-4s] sm:block">
        <div className="glass rounded-[1.2em] p-[1.1em]" style={{ transform: "rotateY(14deg) rotateX(8deg) translateZ(30px)" }}>
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-[0.4em] font-display text-[1em] font-semibold text-ink">
              <BarChart3 className="size-[1.15em] text-brand" />
              Performance<span className="hidden sm:inline"> analysis</span>
            </p>
            <span className="text-[0.8em] font-medium text-steel">Sample</span>
          </div>
          <div className="mt-[0.8em] flex h-[4.5em] items-end gap-[0.5em]">
            {[55, 80, 40, 68, 90].map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-[0.4em] bg-gradient-to-t from-steel to-brand-bright shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Card: books coming soon, with a small 3D book */}
      <div className="animate-float absolute bottom-[1%] left-[2%] w-[50%] [animation-delay:-5s] sm:left-[14%] sm:w-[44%]">
        <div className="glass flex items-center gap-[0.9em] rounded-[1.2em] p-[0.9em]" style={{ transform: "rotateY(10deg) rotateX(8deg) translateZ(50px)" }}>
          <span className="w-[3em] shrink-0">
            <Book3D book={firstBook} tilt={-18} className="w-full text-[4px] sm:text-[5px]" />
          </span>
          <div>
            <p className="text-[0.85em] font-semibold text-brand">Books</p>
            <p className="font-display text-[1.05em] font-semibold text-ink">Coming soon</p>
          </div>
        </div>
      </div>

      {/* Card: package price */}
      <div className="animate-float absolute right-[1%] bottom-[12%] w-[42%] [animation-delay:-1s] sm:bottom-[22%] sm:w-[38%]">
        <div className="gloss-brand rounded-[1.2em] p-[1.1em] text-white" style={{ transform: "rotateY(-20deg) rotateX(10deg) translateZ(60px)" }}>
          <p className="text-[0.85em] font-semibold text-white/85">{complete.testsCount} mock tests</p>
          <p className="mt-[0.2em] font-display text-[1.9em] leading-none font-bold">{formatInr(complete.priceInr)}</p>
          <p className="mt-[0.3em] text-[0.85em] text-white/85">Complete package</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bento                                                               */
/* ------------------------------------------------------------------ */

/** Bento grid of facts taken from the catalogue, not invented numbers. */
export function Bento({ packageCount, examsCovered }: { packageCount: number; examsCovered: number }) {
  const tile = cn(panel, "lift p-6");
  return (
    <section aria-label="At a glance" className="py-14 sm:py-20">
      <Container>
        <div className="grid gap-4 md:grid-cols-4">
          <div className={cn(tile, "flex flex-col justify-between gap-8")}>
            <IconTile icon={<Layers className="size-5" />} />
            <div>
              <p className="bg-gradient-to-b from-brand to-navy bg-clip-text font-display text-6xl font-semibold text-transparent">
                {packageCount}
              </p>
              <p className="mt-1 text-sm text-ink-muted">Study material packages for IMU-CET and sponsorship tests</p>
            </div>
          </div>
          <div className={cn(tile, "flex flex-col justify-between gap-8")}>
            <IconTile icon={<BookOpen className="size-5" />} />
            <div>
              <p className="bg-gradient-to-b from-brand to-navy bg-clip-text font-display text-4xl leading-tight font-semibold text-transparent">
                Books soon
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Printed preparation books for everyone, covering {examsCovered} exams and more.
              </p>
            </div>
          </div>
          <div className="gloss-navy sheen relative flex flex-col justify-between gap-8 overflow-hidden rounded-3xl p-7 text-white md:col-span-2 md:row-span-2">
            <div className="orb absolute -right-16 -bottom-16 size-64 rounded-full opacity-70" aria-hidden />
            <p className="relative font-display text-4xl leading-[1.05] font-semibold tracking-tight uppercase sm:text-5xl lg:text-6xl">
              Chart
              <br />
              your{" "}
              <Link
                href="/guidance"
                aria-label="Explore routes into the Merchant Navy"
                className="inline-flex h-[0.8em] w-[1.6em] items-center justify-center rounded-full bg-white align-middle text-brand shadow-[inset_0_-2px_0_rgb(2_30_78/0.1)] transition-transform hover:scale-105"
              >
                <ArrowRight className="size-[0.5em]" aria-hidden />
              </Link>
              <br />
              course to a career at sea.
            </p>
            <p className="relative max-w-md text-sm text-ice/80">
              DNS, B.Sc. Nautical Science, B.Tech Marine Engineering or GP Rating: start with the route that fits you.
            </p>
          </div>
          <div className="relative min-h-60 overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(2_30_78/0.5)] md:col-span-2">
            <Image src="/images/hero-ship.jpg" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/10 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-6">
              <p className="max-w-xs font-display text-xl font-semibold text-white">Study material built for the real exams.</p>
              <ButtonLink href="/study-material" variant="white" size="sm">
                Study material <ArrowUpRight className="size-4" aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee                                                             */
/* ------------------------------------------------------------------ */

/** Scrolling band of the exams covered. Names are used descriptively only. */
export function ExamMarquee({ brands }: { brands: { slug: string; name: string; logo: string | null }[] }) {
  const row = [...brands, ...brands];
  return (
    <section aria-label="Exams covered" className="border-y border-line bg-gradient-to-r from-ice via-white to-ice py-6">
      <div className="flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_10%,#000_90%,transparent)]">
        <ul className="animate-marquee flex shrink-0 items-center gap-10 pr-10">
          {row.map((brand, i) => (
            <li
              key={`${brand.slug}-${i}`}
              aria-hidden={i >= brands.length}
              className="flex items-center gap-10 font-display text-2xl font-semibold whitespace-nowrap text-navy/80 sm:text-3xl"
            >
              <span className="flex items-center gap-4">
                {brand.logo && <LogoPlate src={brand.logo} alt={i < brands.length ? `${brand.name} logo` : ""} size="md" />}
                {brand.name}
              </span>
              <Waves className="size-5 text-brand" aria-hidden />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

const routeIcons = [Compass, Ship, Anchor, Waves];

export function Routes({ courses }: { courses: Course[] }) {
  return (
    <section aria-labelledby="routes-title" className="py-14 sm:py-20">
      <Container>
        <SectionIntro
          id="routes-title"
          title="Not sure which course fits you? Start here."
          text="The four common ways into a Merchant Navy career, explained for students and parents."
          align="left"
          action={{ label: "All guidance", href: "/guidance" }}
        />
        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-2 pb-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {courses.map((course, i) => {
            const Icon = routeIcons[i % routeIcons.length];
            return (
              <li key={course.slug} className="w-[80%] shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/courses/${course.slug}`}
                  className={cn(panel, "lift sheen group relative flex h-full min-h-72 flex-col justify-between p-6")}
                >
                  <span className="flex items-start justify-between">
                    <IconTile icon={<Icon className="size-6" />} className="size-14 rounded-2xl" />
                    <span className="flex size-9 items-center justify-center rounded-full bg-white text-brand ring-1 ring-line transition-all group-hover:rotate-45 group-hover:bg-brand group-hover:text-white">
                      <ArrowUpRight className="size-4" aria-hidden />
                    </span>
                  </span>
                  <span>
                    <span className="block font-display text-2xl font-semibold text-ink">{course.shortName}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-ink-muted">{course.summary}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Packages                                                            */
/* ------------------------------------------------------------------ */

/** Glossy navy panel with package cards that stack as you scroll (large screens). */
export function Packages({ bundles, singles }: { bundles: ProductView[]; singles: ProductView[] }) {
  return (
    <section aria-labelledby="packages-title" className="px-2 pt-14 sm:pt-20 sm:px-4">
      <div className="gloss-navy relative rounded-[2.5rem] py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.5rem]" aria-hidden>
          <div className="orb absolute -top-24 -left-24 size-80 rounded-full opacity-40" />
        </div>
        <Container className="relative">
          <SectionIntro
            id="packages-title"
            tone="dark"
            title="Test series for IMU-CET and sponsorship selection"
            text="Full mock test series with worked solutions, as single company series or money-saving packages. Every price is shown in full."
            action={{ label: "All test series", href: "/test-series" }}
          />
          <div className="space-y-6">
            {bundles.map((bundle, i) => (
              <div key={bundle.slug} className="lg:sticky" style={{ top: `calc(7.5rem + ${i * 1.5}rem)` }}>
                <BundleCard product={bundle} tone={i === 0 ? "brand" : "white"} />
              </div>
            ))}
          </div>

          <div className="mt-14">
            <h3 className="font-display text-xl font-semibold text-white">Single series</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {singles.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/test-series/${p.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] backdrop-blur transition-colors hover:bg-white/20"
                  >
                    <span className="flex items-center gap-3">
                      {p.logos[0] && <LogoPlate src={p.logos[0].src} alt={p.logos[0].alt} size="xs" className="h-10 w-14" />}
                      <span>
                        <span className="block font-semibold text-white">{p.title.replace(" Mock Test Series", "")}</span>
                        <span className="text-xs text-ice/70">{p.testsCount} tests</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                      {formatInr(p.priceInr)}
                      <ArrowUpRight
                        className="size-4 text-sky transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Books                                                               */
/* ------------------------------------------------------------------ */

export function BooksBand() {
  return (
    <div className="gloss-brand sheen relative overflow-hidden rounded-[2rem] p-8 text-white sm:p-12">
      <Compass className="pointer-events-none absolute -right-16 -bottom-16 size-80 text-white/10" aria-hidden />
      <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
        <div>
          <p className="font-display text-4xl font-semibold sm:text-5xl">Coming Soon.</p>
          <p className="mt-2 text-lg text-white/90 sm:text-xl">Till then, go through our study materials.</p>
        </div>
        <ButtonLink href="/study-material" variant="white" size="lg">
          Go to study material <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>
    </div>
  );
}
