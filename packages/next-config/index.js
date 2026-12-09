/**
 * Base Next.js config for every app: `withBaseConfig({ ...appOverrides })`.
 *
 * A shallow merge, except for what must never be lost or weakened by an app:
 * - security headers: always sent; an app's own headers() is merged in, and may not
 *   redefine one of them (throws - change it here, for every app);
 * - transpilePackages / optimizePackageImports: the app's entries are appended;
 * - poweredByHeader: always false.
 */

/** Internal packages ship raw TypeScript, so every app must transpile them. */
const BASE_TRANSPILE_PACKAGES = [
  "@archetype/env-schema",
  "@archetype/core",
  "@archetype/shared",
  "@archetype/i18n",
];

/** Rewrites `import { X } from "lucide-react"` to per-icon imports (no barrel cost). */
const BASE_OPTIMIZE_PACKAGE_IMPORTS = ["lucide-react"];

/** HSTS: 2 years. No `preload` - joining the browsers' preload list is hard to undo. */
const HSTS_MAX_AGE_SECONDS = 63072000;

/**
 * The API's origin for CSP `connect-src`, from the same env var the apps call it with
 * (one source of truth). Next.js loads `.env*` before this file runs. Throws on a
 * missing or non-http(s) value: a broken CSP would silently block every API call.
 */
function readApiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  let url;
  try {
    url = new URL(raw ?? "");
  } catch {
    url = null;
  }
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) {
    throw new Error(
      "withBaseConfig(): NEXT_PUBLIC_API_BASE_URL must be an http(s) URL (it builds the " +
        "CSP connect-src). Copy .env.example to .env.local before building.",
    );
  }
  return url.origin;
}

/**
 * CSP. `'unsafe-inline'` stays for scripts/styles until nonce-based CSP is wired (App
 * Router's inline hydration scripts); everything else is locked to this origin and the
 * API. Images from another host (e.g. avatars) need that host added to `img-src`.
 */
function buildCsp(apiOrigin) {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

/** The headers every response carries (OWASP Secure Headers Project). */
function buildSecurityHeaders(apiOrigin) {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Content-Security-Policy", value: buildCsp(apiOrigin) },
    {
      key: "Strict-Transport-Security",
      value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`,
    },
    // Isolates this window from cross-origin pages it opens or is opened by.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  ];
}

/** Header names (lower-case) an app may not redefine. */
const PROTECTED_HEADER_NAMES = new Set(
  buildSecurityHeaders("https://placeholder.invalid").map(({ key }) => key.toLowerCase()),
);

/**
 * "/:path*", not "/(.*)": with a basePath, Next.js prefixes the source, and "/(.*)" would
 * no longer match the basePath's own root (e.g. "/it-ticket").
 */
const ALL_PATHS = "/:path*";

/**
 * @param {import('next').NextConfig} [config]
 * @returns {import('next').NextConfig}
 */
function withBaseConfig(config = {}) {
  // Taken out so the spread below can't put the app's raw headers() back.
  const { headers: appHeaders, ...restConfig } = config;

  async function headers() {
    const base = [{ source: ALL_PATHS, headers: buildSecurityHeaders(readApiOrigin()) }];
    if (!appHeaders) return base;

    const merged = base.map((entry) => ({ ...entry, headers: [...entry.headers] }));
    for (const entry of await appHeaders()) {
      const overridden = entry.headers.find(({ key }) =>
        PROTECTED_HEADER_NAMES.has(key.toLowerCase()),
      );
      if (overridden) {
        throw new Error(
          `withBaseConfig(): an app's headers() may not set "${overridden.key}" - it is a ` +
            "base security header; change it in @archetype/next-config for every app.",
        );
      }
      const existing = merged.find((e) => e.source === entry.source);
      if (existing) existing.headers.push(...entry.headers);
      else merged.push(entry);
    }
    return merged;
  }

  return {
    output: "standalone",
    images: { remotePatterns: [] },
    ...restConfig,
    poweredByHeader: false,
    headers,
    transpilePackages: [...BASE_TRANSPILE_PACKAGES, ...(config.transpilePackages ?? [])],
    experimental: {
      ...config.experimental,
      optimizePackageImports: [
        ...BASE_OPTIMIZE_PACKAGE_IMPORTS,
        ...(config.experimental?.optimizePackageImports ?? []),
      ],
    },
  };
}

module.exports = { withBaseConfig };
