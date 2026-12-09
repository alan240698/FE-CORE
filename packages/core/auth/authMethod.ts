import { z } from "zod";

/** All login methods, in display order (SSO first: most users are employees). */
export const AUTH_METHODS = ["sso", "password"] as const;

export const AuthMethodSchema = z.enum(AUTH_METHODS);

export type AuthMethod = z.infer<typeof AuthMethodSchema>;

/** Used when `NEXT_PUBLIC_AUTH_METHODS` is unset. */
export const DEFAULT_AUTH_METHODS: readonly AuthMethod[] = AUTH_METHODS;

/**
 * Parses comma-separated `NEXT_PUBLIC_AUTH_METHODS` into `AUTH_METHODS` order.
 * Throws on an unknown method or empty list: a typo must fail the build, not silently
 * hide a login method.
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
 * Login methods this deployment shows: SSO (employees/contractors) and/or password
 * (external accounts). UI only, not a security boundary: the backend enforces it.
 * Keep "sso" in sync with the backend's `AZURE_SSO_ENABLED` by hand until an endpoint
 * exists (backend tickets IAM/002, IAM/003). No OTP: the backend has none.
 */
export const authMethods: readonly AuthMethod[] = parseAuthMethods(
  process.env.NEXT_PUBLIC_AUTH_METHODS,
);
