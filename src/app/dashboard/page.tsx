import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardApp } from "@/components/dashboard/DashboardApp";
import { PageLoading } from "@/components/PageLoading";

/** Personal to the signed-in student, so there is no shared shell to prerender. */
export const instant = false;

export const metadata: Metadata = {
  title: "My dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DashboardApp />
    </Suspense>
  );
}
