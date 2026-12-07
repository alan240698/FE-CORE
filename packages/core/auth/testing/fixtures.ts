import type { AuthState } from "../authSlice";
import type { SessionPayload } from "../sessionContract";
import type { AuthUserPayload, TokenResponsePayload } from "../tokenResponseSchema";

/**
 * Shared test fixtures for the auth/session tests - ONE copy of the real backend's
 * response shape (DML's `AuthSessionController` + `LoginResource` +
 * `SessionUserResource`, see tokenResponseSchema.ts), so no test hand-types its own
 * slightly different variant of it.
 */

export function makeUserPayload(overrides: Partial<AuthUserPayload> = {}): AuthUserPayload {
  return {
    id: "1",
    email: "a@archetype-group.com",
    display_name: "Nguyen Van A",
    avatar_url: null,
    status: "ACTIVE",
    created_at: null,
    sso_provider: null,
    ...overrides,
  };
}

export function makeTokenPayload(
  overrides: Partial<TokenResponsePayload> = {},
): TokenResponsePayload {
  return {
    token: "access-token-1",
    refresh_token: "refresh-token-1",
    user: makeUserPayload(),
    role: "staff",
    permissions: { access_admin_console: true, manage_users: false },
    ...overrides,
  };
}

/** Laravel's `apiSuccess()` envelope around a token payload. */
export function makeTokenEnvelope(overrides: Partial<TokenResponsePayload> = {}) {
  return { data: makeTokenPayload(overrides), request_id: "req-1", errors: null };
}

/** Laravel's `apiError()` envelope. */
export function makeErrorEnvelope(code: string, message: string) {
  return { data: null, request_id: "req-1", errors: [{ code, field: null, message }] };
}

/** What this app's own session route handlers return on success. */
export function makeSessionPayload(overrides: Partial<SessionPayload> = {}): SessionPayload {
  return {
    accessToken: "access-token-1",
    user: {
      id: "1",
      email: "a@archetype-group.com",
      displayName: "Nguyen Van A",
      avatarUrl: null,
      timeZone: null,
    },
    permissions: ["access_admin_console"],
    role: "staff",
    loginMethod: "password",
    ...overrides,
  };
}

export function makeAuthState(overrides: Partial<AuthState> = {}): AuthState {
  return {
    accessToken: null,
    user: null,
    permissions: [],
    role: null,
    loginMethod: null,
    sessionStatus: "unknown",
    ...overrides,
  };
}
