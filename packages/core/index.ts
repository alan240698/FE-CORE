// THE ONLY public surface of @archetype/core - every other app/module MUST import
// only from here, never import deep into packages/core/auth/*, packages/core/store/*
// ... (ESLint boundaries block this). The export list below is INTENTIONAL, never
// "export *" (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.1 - the real
// performance cost of barrel files).

export { setCredentials, clearCredentials, authReducer, useAuth, SESSION_STATUSES } from "./auth";
export type { AuthState, AuthUser, SetCredentialsPayload, SessionStatus } from "./auth";
export { createBaseQueryWithReauth, jwtBearerStrategy } from "./auth";
export type { AuthStrategy } from "./auth";
export { authMethods, AUTH_METHODS, DEFAULT_AUTH_METHODS, parseAuthMethods } from "./auth";
export type { AuthMethod } from "./auth";
export {
  sessionApi,
  useLoginMutation,
  useExchangeSsoMutation,
  useLogoutMutation,
  getSsoStartUrl,
  refreshSession,
  SessionBootstrap,
  SESSION_API_BASE,
} from "./auth";
export type { LoginCredentials, SessionPayload } from "./auth";
export {
  LOGIN_PATH,
  SSO_CALLBACK_PATH,
  DEFAULT_AFTER_SIGN_IN_PATH,
  RETURN_TO_PARAM,
  SSO_CODE_PARAM,
  resolveReturnTo,
  buildLoginPath,
  buildSsoCallbackPath,
  AUTH_ERROR_KINDS,
  getAuthErrorKind,
  navigateAfterSignIn,
  startSsoSignIn,
  useRedirectWhenSignedIn,
  usePasswordSignIn,
  useSsoCallback,
} from "./auth";
export type { AuthErrorKind, PasswordSignIn, SsoCallbackState } from "./auth";

export { makeStore, baseApi } from "./store";
export type { AppStore, RootState, AppDispatch, ReducersMapObject, InferRootState } from "./store";
export { StoreProvider } from "./store/Provider";

export { useGetMenuQuery } from "./menu/useMenu";
export type { MenuItem } from "./menu/useMenu";

export { useQueryParam } from "./url/useQueryParam";
export { sanitizeReturnPath } from "./url/sanitizeReturnPath";
export { readSearchParam } from "./url/readSearchParam";
export type { SearchParamsRecord } from "./url/readSearchParam";

export { parseApiResponse } from "./api-client/parseApiResponse";

export {
  DATE_TIME_PRESETS,
  CALENDAR_DATE_PRESETS,
  INTL_LOCALE_TAGS,
  INVALID_DATE_TEXT,
  NOW_TICK_INTERVAL_MS,
  ORG_DEFAULT_TIME_ZONE,
  defaultTimeZone,
  parseDefaultTimeZone,
  parseInstant,
  parseCalendarDate,
  normalizeCalendarDate,
  isInstantString,
  createDateFormatter,
  InstantSchema,
  CalendarDateSchema,
  useDateFormatter,
  useNow,
  FormattedInstant,
  FormattedCalendarDate,
  RelativeTime,
  TimeZoneSync,
  choosePreferredTimeZone,
} from "./datetime";
export type {
  DateTimePreset,
  CalendarDatePreset,
  InstantInput,
  CalendarDateParts,
  DateFormatter,
  DateFormatContext,
} from "./datetime";

// serverFetch() is NOT exported here - see server.ts and its own doc comment for why
// it needs a SEPARATE entry point from this file.
