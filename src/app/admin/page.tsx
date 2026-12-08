import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageLoading } from "@/components/PageLoading";

/** Admin only: every request checks the session and role on the server (see /api/admin/*). */
export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminShell />
    </Suspense>
  );
}
