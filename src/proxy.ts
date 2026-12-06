import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/token";

/**
 * Optimistic gate for the dashboard: without a valid-looking session token,
 * /admin pages redirect to the sign-in page before rendering anything. This
 * only checks the token's signature and expiry. Every admin page and API
 * route still validates the session against the database itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = Boolean(await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value));
  const onLogin = pathname === "/admin/login";

  if (onLogin && signedIn) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (!onLogin && !signedIn) {
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
