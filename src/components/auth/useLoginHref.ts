"use client";

import { usePathname } from "next/navigation";

/** Link to the login page that returns the visitor to the current page afterwards. */
export function useLoginHref(mode: "login" | "register" = "login") {
  const pathname = usePathname() ?? "/";
  const params = new URLSearchParams();
  if (pathname !== "/login") params.set("next", pathname);
  if (mode === "register") params.set("mode", "register");
  const q = params.toString();
  return q ? `/login?${q}` : "/login";
}
