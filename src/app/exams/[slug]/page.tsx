import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideTemplate } from "@/components/GuideTemplate";
import { getExam, getFreeTestsForExam, getProductsForExam } from "@/lib/data";
import { patternSummary } from "@/lib/format";

/** Exam guides. Company selection tests live under /sponsorship. */
const examSlugs = ["imu-cet"];

export async function generateStaticParams() {
  return examSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]">): Promise<Metadata> {
  const exam = await getExam((await params).slug);
  if (!exam) return {};
  return {
    title: `${exam.name} guide and mock tests`,
    description: `${exam.name} exam pattern${exam.pattern ? ` (${patternSummary(exam.pattern)})` : ""}, free and paid mock tests with detailed reports.`,
  };
}

export default async function ExamPage({ params }: PageProps<"/exams/[slug]">) {
  const { slug } = await params;
  const exam = examSlugs.includes(slug) ? await getExam(slug) : null;
  if (!exam) notFound();

  const [freeTests, products] = await Promise.all([getFreeTestsForExam(slug), getProductsForExam(slug)]);

  return (
    <GuideTemplate
      title={exam.name}
      intro={`Entrance exam conducted by the ${exam.conductedBy} for its degree and diploma programmes.`}
      officialUrl={exam.officialUrl}
      officialLabel={exam.conductedBy}
      logo={exam.logo ? { src: exam.logo, alt: `${exam.conductedBy} logo` } : null}
      freeTests={freeTests}
      products={products}
      pattern={exam.pattern}
    />
  );
}
