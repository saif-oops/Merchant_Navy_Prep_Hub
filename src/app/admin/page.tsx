import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "@/components/admin/AdminApp";
import { PageLoading } from "@/components/PageLoading";

/** Admin only: every request checks the session and role on the server (see /api/admin/*). */
export const instant = false;

export const metadata: Metadata = {
  title: "Admin · Mock tests",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminApp />
    </Suspense>
  );
}
