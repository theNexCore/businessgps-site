import { NextRequest, NextResponse } from "next/server";

/**
 * Optimistic check only: no session cookie on a /members page → send to /login.
 * The real check (signature, active member, role) happens in lib/members/dal.ts.
 */
export default function proxy(req: NextRequest) {
  if (!req.cookies.get("bgps_session")?.value) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/members/:path*"] };
