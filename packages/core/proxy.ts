// A THIRD public surface, for each app's proxy.ts (Next.js Proxy) only: no React, no
// next/headers - just the request-level security every zone shares.
export { createAppProxy } from "./proxy/createAppProxy";
export type { AppProxyOptions } from "./proxy/createAppProxy";
export { checkSignIn } from "./proxy/sessionGuard";
export {
  buildContentSecurityPolicy,
  createNonce,
  CSP_EXTRA_SOURCE_ENV,
  parseCspSources,
  readCspExtraSources,
} from "./proxy/contentSecurityPolicy";
export type {
  ContentSecurityPolicyOptions,
  CspExtraDirective,
} from "./proxy/contentSecurityPolicy";
