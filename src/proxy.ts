import { NextResponse, type NextRequest } from "next/server";
import { hostOf, isCrossSiteWrite } from "@/lib/request-origin";

const LOGIN_ONLY = ["/dashboard", "/test", "/report", "/admin"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API: refuse writes sent from another website (CSRF guard). Routes still check the session themselves.
  if (pathname.startsWith("/api/")) {
    const blocked = isCrossSiteWrite({
      method: request.method,
      secFetchSite: request.headers.get("sec-fetch-site"),
      origin: request.headers.get("origin"),
      hosts: [request.headers.get("host"), request.headers.get("x-forwarded-host"), hostOf(process.env.NEXT_PUBLIC_SITE_URL)],
    });
    if (blocked) return NextResponse.json({ error: "This request must come from the Merchant Navy Prep Hub website." }, { status: 403 });
    return NextResponse.next();
  }

  // Pages: quick login gate only; each page still checks the session on the server.
  if (!LOGIN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (request.cookies.get("mnph_session")?.value) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/api/:path*", "/dashboard/:path*", "/test/:path*", "/report/:path*", "/admin/:path*"],
};
