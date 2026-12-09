import { fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { Mutex } from "async-mutex";
import { apiBaseUrl } from "../api-client/apiBaseUrl";
import { setCredentials, clearCredentials } from "./authSlice";
import type { AuthState } from "./authSlice";
import type { AuthStrategy } from "./authStrategy";
import { refreshSession } from "./sessionClient";

/**
 * Fixed mutex/401-retry sequence for every auth strategy. Don't add a mechanism here;
 * write an AuthStrategy. Don't import store/index.ts (circular import).
 */
export function createBaseQueryWithReauth(
  strategy: AuthStrategy,
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const rawBaseQuery = fetchBaseQuery({
    baseUrl: apiBaseUrl,
    // Bearer-only: the refresh cookie must never go cross-origin to Laravel, so the API
    // also needs no `supports_credentials` CORS mode.
    credentials: "omit",
    prepareHeaders: (headers, { getState }) =>
      strategy.prepareHeaders(headers, getState() as { auth: AuthState }),
  });

  // One mutex per baseQuery so concurrent 401s trigger a single refresh
  // (RTK Query's "automatic re-authorization" pattern).
  const mutex = new Mutex();

  return async (args, api, extraOptions) => {
    // Wait for any in-progress refresh instead of racing it.
    await mutex.waitForUnlock();
    let result = await rawBaseQuery(args, api, extraOptions);

    if (result.error?.status === 401) {
      if (!mutex.isLocked()) {
        const release = await mutex.acquire();
        try {
          // Re-check: another request may have refreshed while we waited for the lock.
          result = await rawBaseQuery(args, api, extraOptions);
          if (result.error?.status === 401) {
            const refreshed = await strategy.refresh(rawBaseQuery, api, extraOptions);
            if (refreshed) {
              result = await rawBaseQuery(args, api, extraOptions);
            }
          }
        } finally {
          release();
        }
      } else {
        // Another request is refreshing; wait, then retry with its result.
        await mutex.waitForUnlock();
        result = await rawBaseQuery(args, api, extraOptions);
      }
    }

    return result;
  };
}

/**
 * Bearer access token from memory; on 401, refreshes via the same-origin session route.
 * `rawBaseQuery` is unused on purpose: the browser never calls Laravel's refresh directly.
 */
export const jwtBearerStrategy: AuthStrategy = {
  prepareHeaders(headers, state) {
    const token = state.auth.accessToken;
    if (token) headers.set("authorization", `Bearer ${token}`);
    return headers;
  },

  async refresh(_rawBaseQuery, api) {
    const session = await refreshSession();

    if (session) {
      api.dispatch(setCredentials(session));
      return true;
    }

    api.dispatch(clearCredentials());
    return false;
  },
};

export const baseQueryWithReauth = createBaseQueryWithReauth(jwtBearerStrategy);
