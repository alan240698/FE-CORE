import type {
  BaseQueryApi,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { AuthState } from "./authSlice";

/**
 * The pluggable part of auth: how credentials are attached and how a refresh is tried.
 * The mutex/401-retry logic in `createBaseQueryWithReauth()` stays fixed.
 * SSO and password both yield the same token shape, so one strategy covers both; add a
 * new strategy only for a truly different mechanism (API key, other backend).
 */
export interface AuthStrategy {
  /** Attaches this strategy's credential to the request. */
  prepareHeaders(headers: Headers, state: { auth: AuthState }): Headers;

  /**
   * Tries to restore the session after a 401; true means retry the request.
   * Must dispatch its own state changes (setCredentials/clearCredentials).
   */
  refresh(
    rawBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>,
    api: BaseQueryApi,
    extraOptions: object,
  ): Promise<boolean>;
}
