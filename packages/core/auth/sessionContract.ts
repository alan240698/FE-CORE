import { z } from "zod";
import { isTimeZone } from "@archetype/i18n";
import { AuthMethodSchema } from "./authMethod";
import type { AuthMethod } from "./authMethod";
import type { AuthUserPayload, TokenResponsePayload } from "./tokenResponseSchema";

/**
 * Contract shared by the session route handlers (`server/sessionHandler.ts`) and the
 * browser client. Token-Mediating Backend (RFC 10017 §6.2): the refresh token stays in
 * an HttpOnly same-origin cookie, so every zone can restore the session; the browser
 * only gets the short-lived access token.
 */

/** Session routes, served by the shell at the origin root (outside any basePath). */
export const SESSION_API_BASE = "/api/session";

export const SESSION_ACTIONS = ["login", "sso-exchange", "refresh", "logout"] as const;

export type SessionAction = (typeof SESSION_ACTIONS)[number];

export function isSessionAction(value: string): value is SessionAction {
  return (SESSION_ACTIONS as readonly string[]).includes(value);
}

/**
 * CSRF defense (RFC 10017 §6.1.3.3.2): a cross-site page can't send a custom header
 * without a CORS preflight, which these routes never approve. Paired with a server-side
 * `Origin` check (`SameSite` alone fails when sibling apps share the site).
 */
export const SESSION_CSRF_HEADER = "x-archetype-session";
export const SESSION_CSRF_VALUE = "1";

/** Web Lock serializing refreshes across tabs and zones. */
export const SESSION_LOCK_NAME = "archetype:auth-session";

/** BroadcastChannel for cross-tab sign-out. */
export const SESSION_BROADCAST_CHANNEL = "archetype:auth-session-events";

const SessionUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  /** Profile IANA time zone, or null (not sent yet: backend ticket 7). */
  timeZone: z.string().nullable(),
});

/** Session route success body. Never includes the refresh token (cookie only). */
export const SessionPayloadSchema = z.object({
  accessToken: z.string(),
  user: SessionUserSchema,
  permissions: z.array(z.string()),
  role: z.string().nullable(),
  loginMethod: AuthMethodSchema,
});

export type SessionPayload = z.infer<typeof SessionPayloadSchema>;
export type SessionUser = z.infer<typeof SessionUserSchema>;

/** Laravel's snake_case user -> app's camelCase user. */
export function toSessionUser(payload: AuthUserPayload): SessionUser {
  return {
    id: payload.id,
    email: payload.email,
    displayName: payload.display_name,
    avatarUrl: payload.avatar_url,
    // Validate at the boundary: a bad value must never reach Intl.
    timeZone: isTimeZone(payload.timezone) ? payload.timezone : null,
  };
}

/** Flattens the backend's permission flag map to the granted keys. */
export function toPermissionList(permissions: Record<string, boolean> | undefined): string[] {
  if (!permissions) return [];
  return Object.entries(permissions)
    .filter(([, granted]) => granted)
    .map(([permission]) => permission);
}

/**
 * Login method of a refreshed session (a refresh doesn't carry one). `sso_provider` is
 * set exactly for SSO-linked accounts.
 */
export function inferLoginMethod(payload: AuthUserPayload): AuthMethod {
  return payload.sso_provider !== null ? "sso" : "password";
}

/** Token response -> browser-safe session payload (no refresh token). */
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
