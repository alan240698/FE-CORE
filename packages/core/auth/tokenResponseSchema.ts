import { z } from "zod";
import { apiSuccessEnvelope } from "../api-client/apiEnvelope";

/**
 * Token response shape from DML's login/SSO-exchange/refresh (the route is unconfirmed,
 * see `authApiBase.ts`). Kept snake_case to match the wire; `sessionContract.ts`
 * camel-cases it.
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
  // IANA time zone; not sent by the backend yet (backend ticket 7).
  timezone: z.string().nullable().optional(),
  granted_accesses: z.array(z.unknown()).optional(),
});

/**
 * `permissions` is a generic flag map (DML sends one fixed key); `toPermissionList()`
 * flattens it to `string[]`.
 */
export const TokenResponsePayloadSchema = z.object({
  token: z.string(),
  refresh_token: z.string(),
  user: AuthUserPayloadSchema,
  role: z.string().nullable(),
  permissions: z.record(z.string(), z.boolean()).optional(),
});

export const TokenEnvelopeSchema = apiSuccessEnvelope(TokenResponsePayloadSchema);

export type AuthUserPayload = z.infer<typeof AuthUserPayloadSchema>;
export type TokenResponsePayload = z.infer<typeof TokenResponsePayloadSchema>;
