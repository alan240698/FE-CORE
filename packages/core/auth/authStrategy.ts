import type {
  BaseQueryApi,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { AuthState } from "./authSlice";

/**
 * The part of "how auth works" that's allowed to vary without touching
 * createBaseQueryWithReauth() (CLOSED - see authApi.ts). Everything else about
 * authentication (the mutex, the 401-retry sequence, cookie forwarding) is fixed and
 * shared by every strategy - only HOW credentials get attached and HOW a refresh is
 * attempted belong to the strategy.
 *
 * Still exactly one real implementation (`jwtBearerStrategy`, in authApi.ts) even now
 * that the backend has 2 real login mechanisms (SSO via Azure AD, password for
 * `UserType::External` accounts - see `authMethod.ts`). That's deliberate, not an
 * oversight: both mechanisms end up producing the exact same `{token, refresh_token}`
 * shape server-side (`AuthSessionController::buildTokenResponse()` is the one path
 * both `login()` and `exchangeSso()` go through) - so attaching the Bearer token and
 * refreshing it work identically either way. `AuthStrategy` was never the right seam
 * for "which login method" - that toggle lives in `authMethod.ts` and only decides
 * which login UI/entry-point endpoint runs ONCE, at sign-in (`authSession.ts`).
 *
 * This interface still exists for a GENUINELY different mechanism (a module needing
 * an API key, a wholly separate backend with its own token shape, ...) - add a new
 * AuthStrategy and call createBaseQueryWithReauth(thatStrategy) for its own baseApi,
 * without touching this file, jwtBearerStrategy, or the mutex/retry logic every other
 * module relies on.
 */
export interface AuthStrategy {
  /** Attach whatever credential this strategy uses to the outgoing request. */
  prepareHeaders(headers: Headers, state: { auth: AuthState }): Headers;

  /**
   * Attempt to restore a valid session after a 401. Return true if the caller should
   * retry the original request (a new credential is now in place), false if the
   * session is genuinely over. The strategy is responsible for dispatching whatever
   * state change that implies (e.g. setCredentials/clearCredentials) - the mutex/retry
   * logic calling this has no idea what state a given strategy keeps.
   */
  refresh(
    rawBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>,
    api: BaseQueryApi,
    extraOptions: object,
  ): Promise<boolean>;
}
