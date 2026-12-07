import type { AuthErrorKind, AuthMethod, SsoCallbackState } from "@archetype/core";
import type { ShellMessageCatalog } from "../../messages";

/**
 * The sign-in pages' look and wording, in one place: change a class or a message key
 * here and every sign-in component follows. Built only on the shared design tokens
 * (`packages/tailwind-config/theme.css`) and the shared atoms - no one-off colors.
 */
export const AUTH_STYLES = {
  page: "flex min-h-dvh flex-col bg-neutral-50",
  topBar: "flex justify-end p-4",
  main: "flex flex-1 items-start justify-center px-4 pt-[10vh] pb-16",
  // `max-w-96` (24rem), NOT `max-w-sm`: the theme defines `--spacing-sm` (0.5rem), which
  // Tailwind v4 picks over the container size for `max-w-sm` - see
  // .claude/rules/components-and-hooks.md #14.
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

/** The subtitle for a set of enabled methods: the method's own one when there is just
 * one, a "pick the one for your account" one otherwise. */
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

/** A failed SSO callback -> what to tell the user. A rejected code means an expired or
 * reused sign-in link here, not a wrong password. */
export const SSO_CALLBACK_ERROR_KEYS: Record<SsoCallbackError, MessageKey> = {
  missingCode: "ssoErrorMissingCode",
  invalidCredentials: "ssoErrorInvalidCode",
  tooManyAttempts: "signInErrorTooManyAttempts",
  unavailable: "signInErrorUnavailable",
  unknown: "signInErrorUnknown",
};

/** What every login form gets - the same props whichever method is active (see
 * `loginForms.ts`). Lives here, not next to `LOGIN_FORMS`, so the forms don't import the
 * file that imports them. */
export interface LoginFormProps {
  messages: ShellMessageCatalog;
  /** Already sanitized (`resolveReturnTo()`). */
  returnTo: string;
  /** True when this is the only method on the page - only then may a form grab focus
   * (with several methods, focusing one would e.g. pop the phone keyboard for the
   * employees who should just press the SSO button). */
  isOnlyMethod: boolean;
}
