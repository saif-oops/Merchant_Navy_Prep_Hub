import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideTemplate } from "@/components/GuideTemplate";
import { getCompanies, getCompany, getExam, getFreeTestsForExam, getProductsForExam } from "@/lib/data";

export async function generateStaticParams() {
  return (await getCompanies()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/sponsorship/[slug]">): Promise<Metadata> {
  const company = await getCompany((await params).slug);
  return company ? { title: `${company.name} sponsorship guide and mock tests` } : {};
}

export default async function SponsorshipPage({ params }: PageProps<"/sponsorship/[slug]">) {
  const company = await getCompany((await params).slug);
  if (!company) notFound();

  const [freeTests, products, exam] = await Promise.all([
    getFreeTestsForExam(company.slug),
    getProductsForExam(company.slug),
    getExam(company.slug),
  ]);

  return (
    <GuideTemplate
      title={`${company.name} sponsorship`}
      intro={`How cadet sponsorship selection with ${company.name} works, and mock tests to prepare for its selection test.`}
      officialUrl={company.officialUrl}
      officialLabel={company.officialUrl ? `${company.name} official website` : undefined}
      logo={company.logo ? { src: company.logo, alt: `${company.name} logo` } : null}
      freeTests={freeTests}
      products={products}
      pattern={exam?.pattern}
      patternName={`${company.name} selection test`}
    >
      <p>
        {company.name} is named here only to describe its selection test. Merchant Navy Prep Hub is not affiliated with{" "}
        {company.name}.
      </p>
    </GuideTemplate>
  );
}
