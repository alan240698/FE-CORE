// A THIRD public surface, for each app's proxy.ts (Next.js Proxy) only: no React, no
// next/headers - just the request-level security every zone shares.
export { createAppProxy } from "./proxy/createAppProxy";
export type { AppProxyOptions } from "./proxy/createAppProxy";
export { checkSignIn } from "./proxy/sessionGuard";
export {
  buildContentSecurityPolicy,
  createNonce,
  parseImageSources,
} from "./proxy/contentSecurityPolicy";
export type { ContentSecurityPolicyOptions } from "./proxy/contentSecurityPolicy";
