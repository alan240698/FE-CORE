import { createAppProxy } from "@archetype/core/proxy";

// Paths are inside the "/it-ticket" basePath. Everything else needs a session.
export const proxy = createAppProxy({ publicPaths: ["/api/health", "/robots.txt"] });

// Must be a static literal (Next.js reads it at build time). Next.js prefixes the basePath;
// "/" is listed on its own because "/it-ticket" itself has no segment after the prefix.
export const config = {
  matcher: ["/", "/((?!_next/static|_next/image|favicon.ico).*)"],
};
