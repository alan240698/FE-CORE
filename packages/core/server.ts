import "server-only";

// Server-only public surface (@archetype/core/server). Separate from index.ts because
// Client Components import index.ts and Next.js fails the build if next/headers is
// reachable from them. An allowed exception to the no-deep-imports boundary.
export { serverFetch, SERVER_FETCH_AUTH_MODES } from "./api-client/serverFetch";
export type { ServerFetchAuth, ServerFetchOptions } from "./api-client/serverFetch";
export { getRequestLocale } from "./locale/getRequestLocale";
export { getRequestTimeZone, getRequestDateFormatter } from "./datetime/server/getRequestTimeZone";
// Session route handler: server-only (holds the refresh token).
export { handleSessionRequest, SESSION_ERROR_CODES } from "./auth/server/sessionHandler";
export {
  DEFAULT_REFRESH_TOKEN_TTL_SECONDS,
  getSessionServerConfig,
} from "./auth/server/sessionServerConfig";
