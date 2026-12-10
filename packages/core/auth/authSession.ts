import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { apiBaseUrl } from "../api-client/apiBaseUrl";
import { parseApiResponse } from "../api-client/parseApiResponse";
import { AUTH_API_BASE } from "./authApiBase";
import { setCredentials, signedOut } from "./authSlice";
import type { AuthState } from "./authSlice";
import { broadcastSessionEvent } from "./sessionBroadcast";
import { SessionPayloadSchema } from "./sessionContract";
import type { SessionPayload } from "./sessionContract";
import {
  SESSION_REQUEST_HEADERS,
  SESSION_REQUEST_TIMEOUT_MS,
  sessionActionUrl,
} from "./sessionClient";

export interface LoginCredentials {
  /** E-mail or username (the backend accepts either). */
  email: string;
  password: string;
}

/**
 * Login / SSO-exchange / logout via the same-origin session routes, never Laravel
 * directly (the route keeps the refresh token in an HttpOnly cookie).
 * Separate from `baseApi` on purpose: its 401 -> refresh retry would fire on every
 * wrong password.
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
      // Only `logout` needs it (JWT-guarded backend route); harmless elsewhere.
      const token = (getState() as { auth: AuthState }).auth.accessToken;
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    /** Password login (external accounts only; HRM-managed accounts must use SSO). */
    login: builder.mutation<SessionPayload, LoginCredentials>({
      query: (credentials) => ({
        url: sessionActionUrl("login"),
        method: "POST",
        body: credentials,
      }),
      transformResponse: (raw) => parseApiResponse(SessionPayloadSchema, raw, "login"),
      async onQueryStarted(_credentials, { dispatch, queryFulfilled }) {
        // Failure surfaces via the hook's `error`; catch only avoids an unhandled rejection.
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
          /* surfaced via the hook's `error` */
        }
      },
    }),

    /** Exchanges the one-time `sso_code` from the SSO callback URL for a session. */
    exchangeSso: builder.mutation<SessionPayload, { code: string }>({
      query: ({ code }) => ({
        url: sessionActionUrl("sso-exchange"),
        method: "POST",
        body: { code },
      }),
      transformResponse: (raw) => parseApiResponse(SessionPayloadSchema, raw, "exchangeSso"),
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
          /* surfaced via the hook's `error` */
        }
      },
    }),

    /** Clears local credentials whatever the server says, so a network blip can't leave
     * the user signed in. Also wipes the API cache and signs out other tabs. */
    logout: builder.mutation<void, void>({
      query: () => ({ url: sessionActionUrl("logout"), method: "POST" }),
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => {
          /* best-effort */
        });
        dispatch(signedOut());
        broadcastSessionEvent("signedOut");
      },
    }),
  }),
});

export const { useLoginMutation, useExchangeSsoMutation, useLogoutMutation } = sessionApi;

/** SSO start URL to navigate to (not fetch: it redirects to Microsoft). */
export function getSsoStartUrl(returnPath?: string): string {
  // Appended, not resolved: `new URL("/x", base)` would drop a base path (https://host/backend).
  const url = new URL(`${apiBaseUrl.replace(/\/$/, "")}${AUTH_API_BASE}/sso/start`);
  if (returnPath) url.searchParams.set("return", returnPath);
  return url.toString();
}
