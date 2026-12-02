import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/PageLoading";
import { ReportApp } from "@/components/report/ReportApp";

/** Each report belongs to one signed-in student, so there is no shared shell to prerender. */
export const instant = false;

export const metadata: Metadata = {
  title: "Performance report",
  robots: { index: false, follow: false },
};

/** A student's report for one submitted attempt. Access is checked by /api/attempts/[id]/report. */
export default function ReportPage({ params, searchParams }: PageProps<"/report/[attemptId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      {Promise.all([params, searchParams]).then(([{ attemptId }, sp]) => (
        <ReportApp attemptId={attemptId} usedNote={sp.used === "1"} />
      ))}
    </Suspense>
  );
}
