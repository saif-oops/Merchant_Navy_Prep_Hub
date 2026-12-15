import type { Metadata } from "next";
import { BundleCard } from "@/components/cards/cards";
import { SeriesCarousel } from "@/components/cards/SeriesCarousel";
import { ReportShowcase } from "@/components/ReportShowcase";
import { Container, PageHero, SectionIntro } from "@/components/ui/primitives";
import { getBundles, getSingleSeries } from "@/lib/data";

export const metadata: Metadata = {
  title: "Test Series",
  description:
    "Paid mock test series for IMU-CET and six sponsorship companies (Anglo-Eastern, Synergy, Great Eastern, MSC, Fleet and TORM), with worked solutions.",
};

export default async function TestSeriesPage() {
  const [bundles, singles] = await Promise.all([getBundles(), getSingleSeries()]);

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
          <SeriesCarousel products={singles} />
        </section>

        <ReportShowcase />
      </Container>
    </>
  );
}
