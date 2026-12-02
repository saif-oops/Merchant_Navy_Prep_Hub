import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/PageLoading";
import { TestApp } from "@/components/test/TestApp";
import { SEEDED_TEST_CODES } from "@/lib/server/test-seed";

/** Known codes are prerendered as a loading shell; tests added later render on demand. */
export function generateStaticParams() {
  return SEEDED_TEST_CODES.map((code) => ({ code }));
}

export const metadata: Metadata = {
  title: "Mock test",
  robots: { index: false, follow: false },
};

/** The test screen. Access, timer and scoring are all decided by /api/tests and /api/attempts. */
export default function TestPage({ params }: PageProps<"/test/[code]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      {params.then(({ code }) => (
        <TestApp code={code.toUpperCase()} />
      ))}
    </Suspense>
  );
}
