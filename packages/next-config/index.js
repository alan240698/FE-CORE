/**
 * Base Next.js config for every app: `withBaseConfig({ ...appOverrides })`.
 *
 * A shallow merge, except for what must never be lost or weakened by an app:
 * - security headers: always sent; an app's own headers() is merged in, and may not
 *   redefine one of them or the CSP (throws - change it here, for every app);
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
 * The static headers every response carries (OWASP Secure Headers Project). The
 * Content-Security-Policy is NOT here: it needs a fresh nonce per request, so each app's
 * proxy.ts sets it (createAppProxy() in @archetype/core/proxy).
 */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`,
  },
  // Isolates this window from cross-origin pages it opens or is opened by.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

/** Header names (lower-case) an app's headers() may not set - the CSP included, which
 * only the proxy may set. */
const PROTECTED_HEADER_NAMES = new Set([
  ...SECURITY_HEADERS.map(({ key }) => key.toLowerCase()),
  "content-security-policy",
]);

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
    const base = [{ source: ALL_PATHS, headers: [...SECURITY_HEADERS] }];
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
