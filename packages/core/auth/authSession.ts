import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { apiBaseUrl } from "../api-client/apiBaseUrl";
import { parseApiResponse } from "../api-client/parseApiResponse";
import { AUTH_API_BASE } from "./authApiBase";
import { clearCredentials, setCredentials } from "./authSlice";
import type { AuthState } from "./authSlice";
import { SessionPayloadSchema } from "./sessionContract";
import type { SessionPayload } from "./sessionContract";
import {
  SESSION_REQUEST_HEADERS,
  SESSION_REQUEST_TIMEOUT_MS,
  sessionActionUrl,
} from "./sessionClient";

export interface LoginCredentials {
  /** An e-mail address or a username (the real backend's own `AuthLoginRequest`
   * accepts either). */
  email: string;
  password: string;
}

/**
 * Login / SSO-exchange / logout - all against THIS app's own same-origin session route
 * handlers (`sessionContract.ts`), never Laravel directly: the handler talks to Laravel
 * server-to-server and keeps the refresh token in an HttpOnly cookie, handing the
 * browser only the access token.
 *
 * A SEPARATE `createApi` from `baseApi`, on purpose: `baseApi`'s base query retries
 * any 401 through a refresh (authApi.ts). A wrong password is a 401/422 here - routing
 * it through that would fire a pointless refresh on every failed login. These calls
 * are the session machinery itself, not ordinary authenticated API calls.
 * (`.claude/rules/api-and-security.md` #1's "every call goes through baseApi" covers
 * calls to the Laravel API; these never reach it from the browser.)
 *
 * OTP is not handled - the backend has no 2nd-factor step (see `authMethod.ts`). If it
 * is ever added, the integration point is `login`'s response: a "challenge required"
 * shape needs a branch in its `onQueryStarted` before `setCredentials`, plus a 2nd
 * mutation to submit the code.
 */
export const sessionApi = createApi({
  reducerPath: "session",
  baseQuery: fetchBaseQuery({
    credentials: "same-origin",
    timeout: SESSION_REQUEST_TIMEOUT_MS,
    prepareHeaders: (headers, { getState }) => {
      for (const [name, value] of Object.entries(SESSION_REQUEST_HEADERS)) {
        headers.set(name, value);
      }
      // Only `logout` needs it (the backend's logout route sits behind its JWT guard);
      // harmless on the others.
      const token = (getState() as { auth: AuthState }).auth.accessToken;
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    /** Password login - the only method for the backend's `UserType::External`
     * accounts; HRM-managed accounts are rejected and must use SSO (`authMethod.ts`). */
    login: builder.mutation<SessionPayload, LoginCredentials>({
      query: (credentials) => ({
        url: sessionActionUrl("login"),
        method: "POST",
        body: credentials,
      }),
      transformResponse: (raw) => parseApiResponse(SessionPayloadSchema, raw, "login"),
      async onQueryStarted(_credentials, { dispatch, queryFulfilled }) {
        // A rejected login (wrong password, locked account) is an expected outcome,
        // surfaced through the hook's own `error`. Catching here only stops this
        // dangling internal await from becoming an unhandled rejection.
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
          /* intentionally swallowed - see comment above */
        }
      },
    }),

    /** Exchanges the one-time `sso_code` the backend's SSO callback hands the browser
     * (after `getSsoStartUrl()`) for a session - called from the page the SSO flow
     * returns to, reading `sso_code` off its own URL. */
    exchangeSso: builder.mutation<SessionPayload, { code: string }>({
      query: ({ code }) => ({
        url: sessionActionUrl("sso-exchange"),
        method: "POST",
        body: { code },
      }),
      transformResponse: (raw) => parseApiResponse(SessionPayloadSchema, raw, "exchangeSso"),
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        // Same reasoning as `login` - an expired/reused code is an expected failure.
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
          /* intentionally swallowed - see comment in `login` */
        }
      },
    }),

    /** Best-effort: local credentials are cleared whatever the server says (a network
     * blip must never leave the user stuck "logged in" client-side). The route handler
     * clears the cookie the same way. */
    logout: builder.mutation<void, void>({
      query: () => ({ url: sessionActionUrl("logout"), method: "POST" }),
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => {
          /* intentionally swallowed - see doc comment above */
        });
        dispatch(clearCredentials());
      },
    }),
  }),
});

export const { useLoginMutation, useExchangeSsoMutation, useLogoutMutation } = sessionApi;

/**
 * Where to send the browser to start SSO - a NAVIGATION target
 * (`window.location.href = getSsoStartUrl(...)`), not a fetch: the backend's own
 * `startSso()` answers with a redirect to Microsoft. `returnPath` = the page the SSO
 * flow should come back to (which then calls `useExchangeSsoMutation`).
 */
export function getSsoStartUrl(returnPath?: string): string {
  const url = new URL(`${AUTH_API_BASE}/sso/start`, apiBaseUrl);
  if (returnPath) url.searchParams.set("return", returnPath);
  return url.toString();
}
