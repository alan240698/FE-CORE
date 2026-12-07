import { z } from "zod";

/**
 * The real shape Laravel's DML module returns for login/SSO-exchange/refresh
 * (`AuthSessionController::buildTokenResponse()` + `LoginResource` +
 * `SessionUserResource`, read directly from the backend repo, 2026-12-07) - the
 * assumed-generic `/api/auth/*` routes this schema validates against are UNCONFIRMED
 * (see `authApiBase.ts`'s own doc comment), but this payload SHAPE is real, taken from
 * the one actual implementation (DML) that already does this, not guessed
 * independently of it.
 *
 * Field names are Laravel's own (snake_case, matching the real JSON on the wire)
 * deliberately NOT camelCased at this boundary - a future diff against the real
 * backend response stays a straight string comparison. Camel-casing happens once, at
 * the point this gets turned into `AuthUser`/`SetCredentialsPayload` (see authApi.ts's
 * `toAuthUser()`/`toPermissionList()`).
 */
const UserStatusSchema = z.enum(["ACTIVE", "INACTIVE", "LOCKED"]);

export const AuthUserPayloadSchema = z.object({
  id: z.string(),
  email: z.string(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  status: UserStatusSchema,
  created_at: z.string().nullable(),
  primary_role: z.string().nullable().optional(),
  sso_provider: z.string().nullable(),
  // The user's IANA time zone - NOT sent by the backend yet (backend ticket 7); read
  // as soon as it is. Validated in `toSessionUser()`.
  timezone: z.string().nullable().optional(),
  granted_accesses: z.array(z.unknown()).optional(),
});

/**
 * `permissions` is DML's own one-off `{access_admin_console: boolean}` in the real
 * backend response - a fixed, module-specific key. Modeled here as a generic flag map
 * (`Record<string, boolean>`) rather than that one literal key, since a genuinely
 * shared/generic route would reasonably have its own, different permission keys per
 * module -
 * `authApi.ts`'s `toPermissionList()` normalizes whichever keys are actually present
 * into the flat `string[]` shape the rest of this app already expects from
 * `AuthState.permissions`.
 */
export const TokenResponsePayloadSchema = z.object({
  token: z.string(),
  refresh_token: z.string(),
  user: AuthUserPayloadSchema,
  role: z.string().nullable(),
  permissions: z.record(z.string(), z.boolean()).optional(),
});

/**
 * Laravel's `Response::apiSuccess()` macro envelope - every real endpoint wraps its
 * payload this way (confirmed directly in
 * `app/Shared/Providers/SharedServiceProvider.php`). `errors` is `null` on success -
 * an error response uses `apiError()` instead, a different shape entirely (RTK
 * Query's own error channel, not this schema's job to validate).
 */
function apiSuccessEnvelope<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    request_id: z.string(),
    errors: z.null(),
  });
}

export const TokenEnvelopeSchema = apiSuccessEnvelope(TokenResponsePayloadSchema);

export type AuthUserPayload = z.infer<typeof AuthUserPayloadSchema>;
export type TokenResponsePayload = z.infer<typeof TokenResponsePayloadSchema>;
