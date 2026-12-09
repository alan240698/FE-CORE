import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildLoginPath } from "../auth/authRoutes";
import { getSessionCookieName, readCookie } from "../auth/server/cookies";
import { requireSignIn } from "../auth/signInRequirement";

/** Whether the request carries the refresh cookie at all - an optimistic check (Next.js's
 * recommended proxy pattern): a stale cookie still gets through and is caught client-side
 * when the refresh fails. */
export function hasSessionCookie(cookieHeader: string | null): boolean {
  const name = getSessionCookieName(process.env.NODE_ENV === "production");
  return readCookie(cookieHeader, name) !== null;
}

/** True when `pathname` is one of `publicPaths` (an exact path, or anything under it). */
export function isPublicPath(pathname: string, publicPaths: readonly string[]): boolean {
  return publicPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * A 307 to the login page (coming back to this URL afterwards) when the page needs a
 * session and the request has none; `null` when it may go on. The login page lives at
 * the origin's root (the shell), so the redirect is built on the request's own origin.
 */
export function checkSignIn(
  request: NextRequest,
  publicPaths: readonly string[],
): NextResponse | null {
  const { basePath, pathname, search } = request.nextUrl;
  if (!requireSignIn || isPublicPath(pathname, publicPaths)) return null;
  if (hasSessionCookie(request.headers.get("cookie"))) return null;

  // A zone's root is "<basePath>", not "<basePath>/".
  const path = basePath && pathname === "/" ? basePath : `${basePath}${pathname}`;
  const login = new URL(buildLoginPath(`${path}${search}`), request.nextUrl.origin);
  const response = NextResponse.redirect(login, 307);
  response.headers.set("cache-control", "no-store");
  return response;
}
