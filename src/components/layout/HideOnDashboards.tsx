"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Renders its children everywhere except the student dashboard and the admin pages, which have their own top bar. */
export function HideOnDashboards({ children }: { children: ReactNode }) {
  const path = usePathname() ?? "";
  if (path === "/dashboard" || path.startsWith("/dashboard/") || path === "/admin" || path.startsWith("/admin/")) return null;
  return <>{children}</>;
}
