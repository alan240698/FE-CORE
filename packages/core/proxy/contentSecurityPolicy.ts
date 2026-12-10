export interface ContentSecurityPolicyOptions {
  /** Fresh per request (see createNonce()). */
  nonce: string;
  /** The API's origin - the only other host the page may call. */
  apiOrigin: string;
  /** Development needs `'unsafe-eval'` (React's dev tooling). */
  isDevelopment: boolean;
  /** Add `upgrade-insecure-requests` - only when the page itself is served over HTTPS. */
  upgradeInsecureRequests: boolean;
  /** Extra allowed origins per directive (see `CSP_EXTRA_SOURCE_ENV`). */
  extraSources?: Partial<Record<CspExtraDirective, readonly string[]>>;
}

/** The directives a deployment may widen, each from its own runtime env var, and the
 * protocols an origin in it may use. Everything else stays fixed in code. */
export const CSP_EXTRA_SOURCE_ENV = {
  /** e.g. the host serving user avatars. */
  img: { env: "CSP_IMG_SRC", protocols: ["https:"] },
  /** e.g. a WebSocket endpoint or a second API. */
  connect: { env: "CSP_CONNECT_SRC", protocols: ["https:", "wss:"] },
  /** e.g. Cloudflare Turnstile's challenge iframe. */
  frame: { env: "CSP_FRAME_SRC", protocols: ["https:"] },
} as const;

export type CspExtraDirective = keyof typeof CSP_EXTRA_SOURCE_ENV;

/** DNS labels only. The URL parser keeps characters like `;` and `,` in a hostname,
 * and `;` would end the directive and start an injected one. */
const SAFE_HOSTNAME = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;

/** A random, single-use nonce (128 bits, base64). */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * The Content-Security-Policy (Next.js's nonce-based recipe). Scripts run only with
 * this request's nonce; `'strict-dynamic'` lets those scripts load Next.js's chunks. No
 * `'unsafe-inline'` for scripts, so an injected `<script>` can't run. Styles keep
 * `'unsafe-inline'` (React style attributes); everything else is this origin + the API.
 */
export function buildContentSecurityPolicy({
  nonce,
  apiOrigin,
  isDevelopment,
  upgradeInsecureRequests,
  extraSources = {},
}: ContentSecurityPolicyOptions): string {
  const extra = (directive: CspExtraDirective) => extraSources[directive] ?? [];
  const scriptSources = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  if (isDevelopment) scriptSources.push("'unsafe-eval'");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", ...extra("img")].join(" "),
    "font-src 'self' data:",
    ["connect-src 'self'", apiOrigin, ...extra("connect")].join(" "),
    ["frame-src 'self'", ...extra("frame")].join(" "),
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (upgradeInsecureRequests) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/**
 * Parses one `CSP_*_SRC` value: space-separated origins using one of `directive`'s
 * protocols. Throws on anything else - a path, a wildcard, `http:` or a stray `;` would
 * weaken or break the whole policy, so a bad deployment value must fail loudly.
 */
export function parseCspSources(directive: CspExtraDirective, value: string | undefined): string[] {
  const { env, protocols } = CSP_EXTRA_SOURCE_ENV[directive];
  return (value ?? "")
    .split(/\s+/)
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      let url: URL | null = null;
      try {
        url = new URL(entry);
      } catch {
        url = null;
      }
      const allowed: readonly string[] = protocols;
      if (
        !url ||
        !allowed.includes(url.protocol) ||
        !SAFE_HOSTNAME.test(url.hostname) ||
        url.origin !== entry.replace(/\/$/, "")
      ) {
        throw new Error(`${env}: "${entry}" is not an origin using ${protocols.join(" or ")}.`);
      }
      return url.origin;
    });
}

/** Every `CSP_*_SRC` runtime value, parsed. */
export function readCspExtraSources(
  env: Record<string, string | undefined> = process.env,
): Record<CspExtraDirective, string[]> {
  return {
    img: parseCspSources("img", env[CSP_EXTRA_SOURCE_ENV.img.env]),
    connect: parseCspSources("connect", env[CSP_EXTRA_SOURCE_ENV.connect.env]),
    frame: parseCspSources("frame", env[CSP_EXTRA_SOURCE_ENV.frame.env]),
  };
}
