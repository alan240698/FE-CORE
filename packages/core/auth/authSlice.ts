import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthMethod } from "./authMethod";
import type { SessionUser } from "./sessionContract";

/** Mirrors the backend's `SessionUserResource`; `id` is a string there too. */
export type AuthUser = SessionUser;

/**
 * `unknown`: `<SessionBootstrap/>` is still checking (show no login form yet, avoids a flash).
 * `authenticated`: access token in memory. `anonymous`: checked, no session.
 */
export const SESSION_STATUSES = ["unknown", "authenticated", "anonymous"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export interface AuthState {
  /** Short-lived access token, memory only. The refresh token never reaches JS: it
   * lives in an HttpOnly cookie. */
  accessToken: string | null;
  user: AuthUser | null;
  /** Granted permission codes. UI hint only; the server enforces authorization. */
  permissions: string[];
  role: string | null;
  /** Which login mechanism produced the current session; `null` when logged out. */
  loginMethod: AuthMethod | null;
  sessionStatus: SessionStatus;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  permissions: [],
  role: null,
  loginMethod: null,
  sessionStatus: "unknown",
};

export interface SetCredentialsPayload {
  accessToken: string;
  user?: AuthUser;
  permissions?: string[];
  role?: string | null;
  loginMethod?: AuthMethod;
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<SetCredentialsPayload>) {
      state.accessToken = action.payload.accessToken;
      state.sessionStatus = "authenticated";
      if (action.payload.user) state.user = action.payload.user;
      if (action.payload.permissions) state.permissions = action.payload.permissions;
      if (action.payload.role !== undefined) state.role = action.payload.role;
      if (action.payload.loginMethod) state.loginMethod = action.payload.loginMethod;
    },
    /** Session gone. Keeps the API cache so a refetch hitting 401 can't loop on a reset. */
    clearCredentials: resetToAnonymous,
    /** Deliberate sign-out (here or another tab). The store also wipes the API cache so
     * the next user never sees the previous user's data. */
    signedOut: resetToAnonymous,
  },
});

function resetToAnonymous(state: AuthState) {
  state.accessToken = null;
  state.user = null;
  state.permissions = [];
  state.role = null;
  state.loginMethod = null;
  state.sessionStatus = "anonymous";
}

export const { setCredentials, clearCredentials, signedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;
