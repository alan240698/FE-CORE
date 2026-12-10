import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkSignIn, createAppProxy } from "@archetype/core/proxy";
import zoneRoutes from "./zone-routes.generated.js";

// The sign-in pages, the session/health routes and robots.txt stay open without a session.
const appProxy = createAppProxy({
  publicPaths: ["/login", "/auth/sso/callback", "/api", "/robots.txt"],
});

/**
 * 1. "/<module>/*" of an internal module goes to that module's zone (which sets its own
 *    CSP). The sign-in check runs here first: behind this proxy the zone only sees its
 *    internal host, so it couldn't redirect to the public login page. Proxy, not
 *    next.config `rewrites()`: a standalone build freezes rewrites() at build time, while
 *    ZONE_URL_<MODULE> must be read per request. In Swarm, Traefik routes these paths
 *    directly; this covers dev, PM2 and any setup without that rule. Standalone modules
 *    are not listed: they have their own origin and never receive this domain's cookies.
 * 2. Everything else: the shared sign-in check + nonce-based CSP (createAppProxy()).
 */
export function proxy(request: NextRequest): Response {
  const { pathname, search } = request.nextUrl;

  for (const route of zoneRoutes) {
    if (pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)) {
      const signIn = checkSignIn(request, [`${route.prefix}/api/health`]);
      if (signIn) return signIn;

      let origin: string;
      try {
        origin = route.resolveOrigin();
      } catch (err) {
        console.error(err);
        return new NextResponse("Service unavailable", { status: 503 });
      }
      return NextResponse.rewrite(new URL(`${pathname}${search}`, origin));
    }
  }

  return appProxy(request);
}

// Must be a static literal (Next.js reads it at build time).
export const config = {
  matcher: ["/", "/((?!_next/static|_next/image|favicon.ico).*)"],
};
