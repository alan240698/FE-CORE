import { z } from "zod";

export const AUTH_METHODS = ["sso", "password"] as const;

export const AuthMethodSchema = z.enum(AUTH_METHODS);

export type AuthMethod = z.infer<typeof AuthMethodSchema>;

/**
 * Which login mechanism is active for this deployment - "sso" (Azure AD via the
 * backend's IAM `SsoController`, gated by `config/services.php`'s `azure.enabled` /
 * `AZURE_SSO_ENABLED` env var) or "password" (email+password via
 * `AuthService::verifyCredentials()`). Both were verified directly against the real
 * backend repo (2026-12-07): SSO is for `Employee`/`Contractor` accounts
 * (`UserType::isManagedByHrm()`), password login is for `UserType::External` accounts
 * only - the backend itself rejects either method for the wrong account type, this
 * flag is NOT a security boundary, only a UI/UX choice of which login screen to show.
 *
 * No real "which method is active" endpoint exists yet - this value has to be kept in
 * sync BY HAND with the backend's own `AZURE_SSO_ENABLED` flag until one does (see
 * `docs/tasks/IAM/002-cors-csrf-confirmation-cho-fe-cookie-auth.md` in the backend repo
 * for the full investigation this and `authApiBase.ts` are based on). Defaults to
 * "password", same as the backend's own flag defaulting OFF.
 *
 * OTP (password + a one-time code, a 2nd factor) does NOT exist on the backend at all
 * today - an exhaustive grep across the entire backend repo (routes, controllers,
 * config, composer.json, migrations) found zero trace: no package, no table, no route.
 * There is deliberately no 3rd value here for it yet - adding real OTP support means
 * extending this union AND the backend actually building the feature first, not
 * guessing a shape for either side ahead of that.
 */
export const authMethod: AuthMethod = AuthMethodSchema.default("password").parse(
  process.env.NEXT_PUBLIC_AUTH_METHOD,
);
