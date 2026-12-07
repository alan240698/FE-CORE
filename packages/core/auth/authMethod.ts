import { z } from "zod";

/** Every login method the backend has. Also the ORDER the login page shows them in -
 * SSO first: most users are employees (SSO), external accounts are the minority. */
export const AUTH_METHODS = ["sso", "password"] as const;

export const AuthMethodSchema = z.enum(AUTH_METHODS);

export type AuthMethod = z.infer<typeof AuthMethodSchema>;

/** Used when `NEXT_PUBLIC_AUTH_METHODS` is unset - same as `environments.config.ts`. */
export const DEFAULT_AUTH_METHODS: readonly AuthMethod[] = AUTH_METHODS;

/**
 * Parses the `NEXT_PUBLIC_AUTH_METHODS` toggle: a comma-separated list of the methods the
 * login page offers - `"sso,password"` (both), `"sso"` or `"password"` (one of them).
 * Whitespace and duplicates are ignored, and the result is always in `AUTH_METHODS`
 * order, whatever order the env var lists them in.
 *
 * Throws on an unknown method or an empty list: a typo must fail the build loudly, not
 * silently hide a login method (and with it every account that can only use it).
 */
export function parseAuthMethods(value: string | undefined): readonly AuthMethod[] {
  if (value === undefined) {
    return DEFAULT_AUTH_METHODS;
  }

  const requested = new Set(
    value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .map((item) => AuthMethodSchema.parse(item)),
  );

  if (requested.size === 0) {
    throw new Error("NEXT_PUBLIC_AUTH_METHODS must list at least one login method.");
  }

  return AUTH_METHODS.filter((method) => requested.has(method));
}

/**
 * Which login methods this deployment offers - SSO (Azure AD via the backend's IAM
 * `SsoController`, gated by `config/services.php`'s `azure.enabled` /
 * `AZURE_SSO_ENABLED`) and/or password (email+password via
 * `AuthService::verifyCredentials()`). Both were verified against the real backend repo
 * (2026-12-07): SSO is for `Employee`/`Contractor` accounts
 * (`UserType::isManagedByHrm()`), password login is for `UserType::External` accounts
 * only. Both kinds of account exist at the same time, so normally both methods are on.
 * The backend itself rejects either method for the wrong account type - this toggle is
 * NOT a security boundary, only which buttons/forms the login page shows.
 *
 * No real "which methods are enabled" endpoint exists yet - keep "sso" in this list in
 * sync BY HAND with the backend's `AZURE_SSO_ENABLED` until one does (backend tickets
 * IAM/002 + IAM/003).
 *
 * OTP (a 2nd factor) does NOT exist on the backend at all today (an exhaustive grep of
 * the backend repo found no package, table or route). There is deliberately no value for
 * it here - adding it means the backend building the feature first.
 */
export const authMethods: readonly AuthMethod[] = parseAuthMethods(
  process.env.NEXT_PUBLIC_AUTH_METHODS,
);
