import { createMessages } from "@archetype/i18n";

// The workspace chrome's wording lives in @archetype/shared (one copy for every zone).
export const en = createMessages({
  heading: "Archetype Group Intranet",
  navLoading: "Loading menu...",
  navError: "Could not load the menu",
  navEmpty: "No module has been granted yet",
  userGreetingPrefix: "Hello, ",
  userGuest: "Guest",
  errorTitle: "An unexpected error occurred",
  errorRetry: "Retry",
  notFoundTitle: "Page not found",
  brandName: "Archetype Group",
  productName: "Intranet portal",
  languageLabel: "Language",
  // Sign-in pages - (auth)/login, (auth)/auth/sso/callback
  signInTitle: "Sign in",
  signInSubtitlePassword: "Use your account to continue.",
  signInSubtitleSso: "Use your company Microsoft account to continue.",
  signInSubtitleMultiple:
    "Employees sign in with Microsoft. External accounts use email and password.",
  signInMethodDivider: "or",
  signInEmailLabel: "Email or username",
  signInPasswordLabel: "Password",
  signInSubmit: "Sign in",
  signInWithSso: "Sign in with Microsoft",
  signInCheckingSession: "Checking your session…",
  signInRedirecting: "Signing you in…",
  signInBackToLogin: "Back to sign in",
  signInErrorInvalidCredentials: "Incorrect email or password.",
  signInErrorTooManyAttempts: "Too many attempts. Please wait a moment and try again.",
  signInErrorUnavailable: "The sign-in service is unavailable. Please try again later.",
  signInErrorUnknown: "Something went wrong. Please try again.",
  ssoErrorInvalidCode: "This sign-in link has expired or was already used. Please sign in again.",
  ssoErrorMissingCode: "The sign-in response is incomplete. Please sign in again.",
});
