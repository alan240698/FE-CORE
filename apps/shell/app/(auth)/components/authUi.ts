import type { AuthErrorKind, AuthMethod, SsoCallbackState } from "@archetype/core";
import type { ShellMessageCatalog } from "../../messages";

/**
 * Sign-in pages' classes and message keys in one place.
 * Uses only shared design tokens and atoms - no one-off colors.
 */
export const AUTH_STYLES = {
  page: "flex min-h-dvh flex-col bg-neutral-50",
  topBar: "flex justify-end p-4",
  main: "flex flex-1 items-start justify-center px-4 pt-[10vh] pb-16",
  // `max-w-96`, not `max-w-sm`: the theme's `--spacing-sm` wins over the container
  // size (.claude/rules/components-and-hooks.md #14).
  column: "flex w-full max-w-96 flex-col gap-6",
  brand: "flex flex-col items-center gap-0.5 text-center",
  panel: "flex flex-col gap-6 rounded-card border border-line bg-surface-card p-6 sm:p-8",
  panelHeader: "flex flex-col gap-1",
  form: "flex flex-col gap-4",
  // Stacks every enabled login method, with an "or" divider between them.
  methods: "flex flex-col gap-5",
  alert: "rounded-card border border-error/30 bg-error/5 px-3 py-2",
  status: "flex items-center gap-2",
  spinner: "inline-flex h-4 w-4 shrink-0 animate-spin text-neutral-500",
  footer: "flex justify-center",
} as const;

/** Names of the password form's fields - also what the session route expects. */
export const LOGIN_FIELDS = {
  email: "email",
  password: "password",
} as const;

type MessageKey = keyof ShellMessageCatalog;

/** The login page's subtitle when only that one method is enabled. */
export const SIGN_IN_SUBTITLE_KEYS: Record<AuthMethod, MessageKey> = {
  password: "signInSubtitlePassword",
  sso: "signInSubtitleSso",
};

/** The login page's subtitle when more than one method is enabled. */
export const SIGN_IN_SUBTITLE_MULTIPLE_KEY: MessageKey = "signInSubtitleMultiple";

/** Label of the divider between 2 login methods. */
export const SIGN_IN_METHOD_DIVIDER_KEY: MessageKey = "signInMethodDivider";

/** Subtitle for the enabled methods: the method's own when only one, else the generic one. */
export function getSignInSubtitleKey(methods: readonly AuthMethod[]): MessageKey {
  const [onlyMethod] = methods;
  return methods.length === 1 && onlyMethod
    ? SIGN_IN_SUBTITLE_KEYS[onlyMethod]
    : SIGN_IN_SUBTITLE_MULTIPLE_KEY;
}

/** A failed password sign-in -> what to tell the user. */
export const SIGN_IN_ERROR_KEYS: Record<AuthErrorKind, MessageKey> = {
  invalidCredentials: "signInErrorInvalidCredentials",
  tooManyAttempts: "signInErrorTooManyAttempts",
  unavailable: "signInErrorUnavailable",
  unknown: "signInErrorUnknown",
};

type SsoCallbackError = Extract<SsoCallbackState, { status: "error" }>["reason"];

/** A failed SSO callback -> what to tell the user. A rejected code here means an
 * expired or reused sign-in link, not a wrong password. */
export const SSO_CALLBACK_ERROR_KEYS: Record<SsoCallbackError, MessageKey> = {
  missingCode: "ssoErrorMissingCode",
  invalidCredentials: "ssoErrorInvalidCode",
  tooManyAttempts: "signInErrorTooManyAttempts",
  unavailable: "signInErrorUnavailable",
  unknown: "signInErrorUnknown",
};

/** Props shared by every login form (see `loginForms.ts`). Kept here to avoid an
 * import cycle with `LOGIN_FORMS`. */
export interface LoginFormProps {
  messages: ShellMessageCatalog;
  /** Already sanitized (`resolveReturnTo()`). */
  returnTo: string;
  /** Only the sole method may grab focus (e.g. don't pop the phone keyboard when
   * SSO is also offered). */
  isOnlyMethod: boolean;
}
