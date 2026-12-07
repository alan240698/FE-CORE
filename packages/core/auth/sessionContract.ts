import { z } from "zod";
import { isTimeZone } from "@archetype/i18n";
import { AuthMethodSchema } from "./authMethod";
import type { AuthMethod } from "./authMethod";
import type { AuthUserPayload, TokenResponsePayload } from "./tokenResponseSchema";

/**
 * The contract between this app's own session route handlers (the server half -
 * `server/sessionHandler.ts`, mounted at `apps/shell/app/api/session/[action]/route.ts`)
 * and the browser (the client half - `sessionClient.ts`, `authSession.ts`). Shared by
 * both so neither can drift from the other: one set of constants, one response schema.
 *
 * Architecture (RFC 10017 "OAuth 2.0 for Browser-Based Applications" §6.2,
 * "Token-Mediating Backend"): the REFRESH token never reaches JavaScript - the session
 * route handler keeps it in an HttpOnly cookie on this app's own origin. The browser
 * only ever receives the short-lived ACCESS token (kept in Redux memory, see
 * authSlice.ts). Because every zone (shell, it-ticket, ...) is served from the SAME
 * origin, that one cookie restores the session in every zone after a cross-zone full
 * page load - the reason this exists (see `.claude/rules/api-and-security.md` #7).
 */

/** Same-origin base path of the session route handlers. Owned by the shell app (served
 * at the origin's root, outside every module's basePath), so every zone reaches the
 * same handlers. */
export const SESSION_API_BASE = "/api/session";

export const SESSION_ACTIONS = ["login", "sso-exchange", "refresh", "logout"] as const;

export type SessionAction = (typeof SESSION_ACTIONS)[number];

export function isSessionAction(value: string): value is SessionAction {
  return (SESSION_ACTIONS as readonly string[]).includes(value);
}

/**
 * CSRF defense for the session routes (RFC 10017 §6.1.3.3.2): every request must carry
 * this static header. A cross-site page cannot add a custom header without a CORS
 * preflight, which these same-origin-only routes never approve - so a forged
 * cross-site request is rejected before it can use the refresh cookie. Paired with an
 * `Origin` check server-side (`SameSite` alone is not enough when sibling apps share
 * the same site).
 */
export const SESSION_CSRF_HEADER = "x-archetype-session";
export const SESSION_CSRF_VALUE = "1";

/** Web Locks name serializing refreshes across every tab and every zone (same origin =
 * same lock manager) - see sessionClient.ts. */
export const SESSION_LOCK_NAME = "archetype:auth-session";

const SessionUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  /** The user's own IANA time zone from their profile, or null when unset (backend
   * ticket 7) - drives which zone dates are shown in (`<TimeZoneSync/>`). */
  timeZone: z.string().nullable(),
});

/** What the session route handlers return on success - camelCase, and deliberately
 * WITHOUT the refresh token (it only ever travels as an HttpOnly cookie). */
export const SessionPayloadSchema = z.object({
  accessToken: z.string(),
  user: SessionUserSchema,
  permissions: z.array(z.string()),
  role: z.string().nullable(),
  loginMethod: AuthMethodSchema,
});

export type SessionPayload = z.infer<typeof SessionPayloadSchema>;
export type SessionUser = z.infer<typeof SessionUserSchema>;

/** Laravel's snake_case user (`SessionUserResource`) -> this app's camelCase user. The
 * ONE place this translation happens. */
export function toSessionUser(payload: AuthUserPayload): SessionUser {
  return {
    id: payload.id,
    email: payload.email,
    displayName: payload.display_name,
    avatarUrl: payload.avatar_url,
    // Validated here, at the boundary: a bad value from the API must never reach Intl.
    timeZone: isTimeZone(payload.timezone) ? payload.timezone : null,
  };
}

/** The real backend returns `permissions` as a module-specific flag map (DML:
 * `{access_admin_console: boolean}`); flattens the granted (`true`) keys into the
 * generic `string[]` the rest of the app uses. */
export function toPermissionList(permissions: Record<string, boolean> | undefined): string[] {
  if (!permissions) return [];
  return Object.entries(permissions)
    .filter(([, granted]) => granted)
    .map(([permission]) => permission);
}

/**
 * Which login method a REFRESHED session belongs to, when the caller can't know it
 * (a refresh carries no method of its own). Grounded in the real backend: SSO is only
 * allowed for HRM-managed accounts, password only for External ones, and
 * `SessionUserResource.sso_provider` is set exactly for SSO-linked accounts - so the
 * user record itself answers it, no extra cookie needed.
 */
export function inferLoginMethod(payload: AuthUserPayload): AuthMethod {
  return payload.sso_provider !== null ? "sso" : "password";
}

/** Laravel's full token response -> the browser-safe session payload (no refresh
 * token). */
export function toSessionPayload(
  payload: TokenResponsePayload,
  loginMethod: AuthMethod = inferLoginMethod(payload.user),
): SessionPayload {
  return {
    accessToken: payload.token,
    user: toSessionUser(payload.user),
    permissions: toPermissionList(payload.permissions),
    role: payload.role,
    loginMethod,
  };
}
