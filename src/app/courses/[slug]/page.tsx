import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideTemplate } from "@/components/GuideTemplate";
import { getBundles, getCourse, getCourses, getFreeTests } from "@/lib/data";

export async function generateStaticParams() {
  return (await getCourses()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await getCourse((await params).slug);
  return course ? { title: `${course.name}: admission and preparation`, description: course.summary } : {};
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const course = await getCourse((await params).slug);
  if (!course) notFound();

  // GP Rating has no test series yet; the other courses link to the packages.
  const hasTests = course.slug !== "gp-rating";
  const [freeTests, bundles] = hasTests ? await Promise.all([getFreeTests(), getBundles()]) : [[], []];

  return <GuideTemplate title={course.name} intro={course.summary} freeTests={freeTests} products={bundles} />;
}
