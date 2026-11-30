import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import zoneRoutes from "./zone-routes.generated.js";

/**
 * Multi-Zones proxy: forwards "/<module>/*" to that module's own origin (see
 * modules.config.ts for the module list, scripts/generate-infra.ts for how
 * zone-routes.generated.js's data table is produced).
 *
 * Deliberately Next.js's Proxy convention (this file - "Middleware" prior to Next.js
 * 16, same mechanism renamed, see https://nextjs.org/docs/messages/middleware-to-proxy),
 * NOT next.config.ts's `rewrites()` option (the far more common way to do this for
 * Next.js Multi-Zones) - an "internal" module's destination depends on an env var
 * (ZONE_URL_<MODULE>) that MUST stay swappable per deployment (dev/staging/prod, a
 * bare-VM/PM2 setup vs a real Docker Swarm service) WITHOUT rebuilding the image.
 * Confirmed by a real test (2026-11-30, see
 * docker-implementation-2026-11-30.md, repo
 * archetype-intranet-new): under `output: "standalone"`, `rewrites()`'s return value
 * gets evaluated ONCE at `next build` and frozen into the compiled server - a
 * `docker run -e ZONE_URL_IT_TICKET=...` at container start has ZERO effect on it.
 * This file's function body is preserved as real executable code in that same build
 * output, so `process.env` reads inside it (via `resolveOrigin()` below) stay
 * genuinely dynamic per request - confirmed the same way.
 *
 * In real production (Docker Swarm + Traefik), an "internal" module's own
 * `infra/swarm/<module>.yml` already gives it a direct Traefik PathPrefix route at the
 * edge, bypassing this shell entirely for that path - this proxy is what actually runs
 * for every OTHER way this app gets served: `pnpm run dev`, a bare-VM/PM2 deploy, or
 * any setup without that same Traefik rule in front.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  for (const route of zoneRoutes) {
    if (pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)) {
      return NextResponse.rewrite(new URL(`${pathname}${search}`, route.resolveOrigin()));
    }
  }

  return NextResponse.next();
}

// A static literal, NOT derived from zoneRoutes - Next.js needs to statically read
// this pattern, so it stays a well-known fixed idiom (skip Next's own static assets);
// the actual per-module prefix matching happens in real, executed code above instead.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
