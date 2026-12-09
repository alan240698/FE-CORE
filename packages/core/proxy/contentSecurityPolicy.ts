export interface ContentSecurityPolicyOptions {
  /** Fresh per request (see createNonce()). */
  nonce: string;
  /** The API's origin - the only other host the page may call. */
  apiOrigin: string;
  /** Development needs `'unsafe-eval'` (React's dev tooling). */
  isDevelopment: boolean;
  /** Add `upgrade-insecure-requests` - only when the page itself is served over HTTPS. */
  upgradeInsecureRequests: boolean;
  /** Extra origins images may load from (e.g. the avatar host). */
  imageSources?: readonly string[];
}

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
  imageSources = [],
}: ContentSecurityPolicyOptions): string {
  const scriptSources = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  if (isDevelopment) scriptSources.push("'unsafe-eval'");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", ...imageSources].join(" "),
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (upgradeInsecureRequests) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/**
 * Parses `CSP_IMG_SRC`: space-separated https origins. Throws on anything else (a path,
 * a wildcard, `http:` or a stray `;` would weaken or break the policy).
 */
export function parseImageSources(value: string | undefined): string[] {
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
      if (url?.protocol !== "https:" || url.origin !== entry.replace(/\/$/, "")) {
        throw new Error(
          `CSP_IMG_SRC: "${entry}" is not an https origin (e.g. https://cdn.example.com).`,
        );
      }
      return url.origin;
    });
}
