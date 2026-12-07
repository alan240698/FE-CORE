import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthMethod } from "./authMethod";
import type { SessionUser } from "./sessionContract";

/**
 * Shaped after the real backend's `SessionUserResource` (see `tokenResponseSchema.ts`).
 * `id` is a `string` because the backend itself casts it to one (`(string) $user->id`).
 */
export type AuthUser = SessionUser;

/**
 * - `unknown`: not resolved yet - the app just loaded and `<SessionBootstrap/>` is still
 *   asking the session route whether a session exists. UI should show neither the
 *   logged-in view nor a login form yet (avoids a login-form flash on every reload).
 * - `authenticated`: an access token is in memory.
 * - `anonymous`: resolved, and there is no session (never logged in, logged out, or the
 *   refresh cookie expired/was revoked).
 */
export const SESSION_STATUSES = ["unknown", "authenticated", "anonymous"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export interface AuthState {
  /** The short-lived access token - memory only (`.claude/rules/api-and-security.md`
   * #7). The REFRESH token is deliberately absent from this state: it never reaches
   * JavaScript at all, it lives in an HttpOnly cookie set by this app's own session
   * route handlers (see `sessionContract.ts`). */
  accessToken: string | null;
  user: AuthUser | null;
  /** Flat list of granted permission codes (see `sessionContract.ts`'s
   * `toPermissionList()`). A UI convenience only - real authorization is enforced
   * server-side (`.claude/rules/api-and-security.md` #6). */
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
    clearCredentials(state) {
      state.accessToken = null;
      state.user = null;
      state.permissions = [];
      state.role = null;
      state.loginMethod = null;
      state.sessionStatus = "anonymous";
    },
  },
});

export const { setCredentials, clearCredentials } = authSlice.actions;
export const authReducer = authSlice.reducer;
