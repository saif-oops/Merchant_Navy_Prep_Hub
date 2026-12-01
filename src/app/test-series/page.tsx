import type { Metadata } from "next";
import Link from "next/link";
import { BundleCard, SeriesCard } from "@/components/cards/cards";
import { Container, PageHero, SectionIntro } from "@/components/ui/primitives";
import { getBundles, getFreeTests, getProducts, getSingleSeries } from "@/lib/data";
import { formatInr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Test Series",
  description:
    "Paid mock test series for IMU-CET and six sponsorship companies (Anglo-Eastern, Synergy, Great Eastern, MSC, Fleet and TORM), with worked solutions.",
};

export default async function TestSeriesPage() {
  const [bundles, singles, all, freeTests] = await Promise.all([
    getBundles(),
    getSingleSeries(),
    getProducts(),
    getFreeTests(),
  ]);

  return (
    <>
      <PageHero
        title="Test series"
        intro="Full mock test series for IMU-CET and six sponsorship companies, with worked solutions. Choose a single series or save with a package."
      />

      <Container className="space-y-20 py-16">
        <section aria-labelledby="packages-title" className="space-y-6">
          <h2 id="packages-title" className="sr-only">Packages</h2>
          {bundles.map((bundle, i) => (
            <BundleCard key={bundle.slug} product={bundle} tone={i === 0 ? "brand" : "white"} />
          ))}
        </section>

        <section aria-labelledby="series-title">
          <SectionIntro id="series-title" title="Individual test series" align="left" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {singles.map((product) => (
              <SeriesCard key={product.slug} product={product} />
            ))}
          </div>
        </section>

        <section aria-labelledby="price-title">
          <SectionIntro id="price-title" title="Everything in one table" align="left" />
          <div className="overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[520px] text-left text-sm">
              <caption className="sr-only">All mock test products and prices</caption>
              <thead className="bg-ice text-ink">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Product</th>
                  <th scope="col" className="px-5 py-3.5 text-center font-semibold">Mock tests</th>
                  <th scope="col" className="px-5 py-3.5 text-right font-semibold">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink-muted">
                {freeTests.map((t) => (
                  <tr key={t.slug}>
                    <td className="px-5 py-3">
                      <Link href="/mock-tests" className="hover:text-brand hover:underline">{t.title}</Link>
                    </td>
                    <td className="px-5 py-3 text-center tabular-nums">1</td>
                    <td className="px-5 py-3 text-right font-semibold text-brand">Free</td>
                  </tr>
                ))}
                {all.map((p) => (
                  <tr key={p.slug}>
                    <td className="px-5 py-3">
                      <Link href={`/study-material/${p.slug}`} className="hover:text-brand hover:underline">{p.title}</Link>
                    </td>
                    <td className="px-5 py-3 text-center tabular-nums">{p.testsCount}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-ink">{formatInr(p.priceInr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Container>
    </>
  );
}
