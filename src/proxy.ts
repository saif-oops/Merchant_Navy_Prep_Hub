import { NextResponse, type NextRequest } from "next/server";

// Quick gate only: pages under these paths must still check the session on the server.
export function proxy(request: NextRequest) {
  if (request.cookies.get("mnph_session")?.value) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/test/:path*", "/report/:path*", "/admin/:path*"],
};
