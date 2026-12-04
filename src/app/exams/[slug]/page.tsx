import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideTemplate } from "@/components/GuideTemplate";
import { getExam, getFreeTestsForExam, getProductsForExam } from "@/lib/data";

/** Exam guides. Company selection tests live under /sponsorship. */
const examSlugs = ["imu-cet"];

export async function generateStaticParams() {
  return examSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]">): Promise<Metadata> {
  const exam = await getExam((await params).slug);
  return exam ? { title: `${exam.name} guide and mock tests` } : {};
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
