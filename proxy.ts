import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Optimistic cookie check only — not a security boundary.
// Pages and server actions must still call auth.api.getSession().
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL('/authenticate', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard', '/notes/:path*'],
};
