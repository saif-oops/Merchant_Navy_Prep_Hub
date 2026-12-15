import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { ExamPatternCard } from "@/components/ExamPatternCard";
import { ReportShowcase } from "@/components/ReportShowcase";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumb, Container, Fact, LogoPlate, Notice, PageHero, TO_BE_ANNOUNCED, panel } from "@/components/ui/primitives";
import { getExam, getFreeTestsForExam, getIncludedProducts, getProduct, getProducts } from "@/lib/data";
import { formatInr } from "@/lib/format";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/test-series/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.title,
    description: `${product.title}: ${product.testsCount} mock tests for ${formatInr(product.priceInr)}.`,
  };
}

export default async function ProductPage({ params }: PageProps<"/test-series/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const [included, exam, freeTests] = await Promise.all([
    getIncludedProducts(product),
    product.examSlug ? getExam(product.examSlug) : null,
    product.examSlug ? getFreeTestsForExam(product.examSlug) : [],
  ]);

  const priceBox = (
    <div className={`${panel} p-6`}>
      <p className="font-display text-5xl font-semibold text-ink">{formatInr(product.priceInr)}</p>
      {product.separateTotalInr !== null && product.savingsInr !== null && product.savingsInr > 0 && (
        <p className="mt-1 text-sm text-ink-muted">
          <span className="line-through">{formatInr(product.separateTotalInr)}</span> if bought separately · save{" "}
          <strong className="text-brand">{formatInr(product.savingsInr)}</strong>
        </p>
      )}
      <dl className="mt-5">
        <Fact label="Mock tests" value={product.testsCount} />
        <Fact label="Price per test" value={formatInr(product.pricePerTestInr)} />
        <Fact label="Validity" value={product.validity ?? TO_BE_ANNOUNCED} />
        <Fact label="Attempts per test" value={product.attemptsPerTest ?? TO_BE_ANNOUNCED} />
      </dl>
      <AddToCartButton slug={product.slug} className="mt-6" />
      <p className="mt-2 text-center text-xs text-ink-muted">Pay securely with UPI, card or net banking. Tests unlock right after payment.</p>
    </div>
  );

  return (
    <>
      <PageHero title={product.title} intro={`${product.testsCount} mock tests`}>
        {product.logos.length > 0 && !product.banner && (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Exams covered">
            {product.logos.map((l) => (
              <li key={l.src}>
                <LogoPlate src={l.src} alt={l.alt} size={product.logos.length > 1 ? "sm" : "lg"} />
              </li>
            ))}
          </ul>
        )}
        <Breadcrumb items={[{ label: "Test series", href: "/test-series" }, { label: product.title }]} />
      </PageHero>

      <Container className="grid gap-10 py-16 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          {product.banner && (
            <Image
              src={product.banner.src}
              alt={product.banner.alt}
              width={1280}
              height={720}
              priority
              sizes="(min-width: 1024px) 780px, 100vw"
              className="aspect-video w-full rounded-3xl object-cover shadow-[0_30px_60px_-30px_rgb(2_30_78/0.5)] ring-1 ring-line"
            />
          )}
          <div className="lg:hidden">{priceBox}</div>

          <section aria-labelledby="included-title">
            <h2 id="included-title" className="font-display text-2xl font-semibold text-ink">What&apos;s included</h2>
            <ul className="mt-5 space-y-3 text-ink-muted">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
          </section>

          {included.length > 0 && (
            <section aria-labelledby="contents-title">
              <h2 id="contents-title" className="font-display text-2xl font-semibold text-ink">Package contents</h2>
              <ul className="mt-5 divide-y divide-line rounded-3xl border border-line">
                {included.map((p) => (
                  <li key={p.slug} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                    <Link href={`/test-series/${p.slug}`} className="font-semibold text-ink hover:underline">
                      {p.title}
                    </Link>
                    <span className="shrink-0 text-ink-muted tabular-nums">
                      {p.testsCount} tests · {formatInr(p.priceInr)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ReportShowcase stacked />

          {exam?.pattern && <ExamPatternCard name={exam.name} pattern={exam.pattern} />}

          {exam && !exam.pattern && (
            <Notice title="About the exam pattern">
              <p>
                These tests are modelled on publicly available information about the {exam.name}. We are verifying the
                pattern against official sources and will show the confirmed pattern here before launch.
              </p>
            </Notice>
          )}

          {freeTests.length > 0 && (
            <div className={`${panel} p-6`}>
              <p className="font-display text-lg font-semibold text-ink">Try before you buy</p>
              <p className="mt-1 text-sm text-ink-muted">
                {freeTests.map((t) => t.title).join(" and ")} {freeTests.length > 1 ? "are" : "is"} free after registration.
              </p>
              <ButtonLink href="/mock-tests" variant="outline" size="sm" className="mt-4">
                See free tests
              </ButtonLink>
            </div>
          )}
        </div>

        <aside aria-label="Price and purchase" className="hidden h-fit lg:sticky lg:top-32 lg:block">
          {priceBox}
        </aside>
      </Container>
    </>
  );
}
