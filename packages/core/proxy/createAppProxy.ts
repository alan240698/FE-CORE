import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { apiBaseUrl } from "../api-client/apiBaseUrl";
import {
  buildContentSecurityPolicy,
  createNonce,
  parseImageSources,
} from "./contentSecurityPolicy";
import { checkSignIn } from "./sessionGuard";

export interface AppProxyOptions {
  /** Paths (inside this app's basePath) open without a session - sign-in pages, health. */
  publicPaths: readonly string[];
}

const API_ORIGIN = new URL(apiBaseUrl).origin;

function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (forwarded ?? request.nextUrl.protocol.replace(":", "")) === "https";
}

/**
 * Every app's Next.js Proxy: sends an anonymous visitor of a non-public page to the login
 * page, and gives every response a fresh-nonce Content-Security-Policy. The policy is
 * also set on the REQUEST so Next.js stamps the nonce on its own scripts - which only
 * happens for dynamically rendered pages (every page here reads cookies).
 */
export function createAppProxy({ publicPaths }: AppProxyOptions) {
  // Parsed once per server start: a bad value fails every request loudly.
  const imageSources = parseImageSources(process.env.CSP_IMG_SRC);

  return function proxy(request: NextRequest): Response {
    const signIn = checkSignIn(request, publicPaths);
    if (signIn) return signIn;

    const policy = buildContentSecurityPolicy({
      nonce: createNonce(),
      apiOrigin: API_ORIGIN,
      isDevelopment: process.env.NODE_ENV === "development",
      upgradeInsecureRequests: isHttps(request),
      imageSources,
    });

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("content-security-policy", policy);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("content-security-policy", policy);
    return response;
  };
}
