# `@archetype/core` — the Open/Closed contract

> This package is the shared foundation for **every** app in the monorepo (`shell`,
> `it-ticket`, and future modules: `hrm`, `abi`, `dml`...). This package's survival
> principle: **closed for modification, open for extension** (the Open/Closed
> Principle). Read this file BEFORE planning to edit any file in `packages/core/`.

## The most important rule

**Never edit a file in `packages/core/` to add a feature for one specific module.** If
you find yourself needing to edit `packages/core/store/index.ts` or any other file here
to make your module work — stop, that's a sign you're doing it the wrong way. Read
"The right way to extend it" below.

## What's FIXED (closed, must not be edited)

| File                | Fixed role                                                                                                                                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth/authSlice.ts` | One fixed shape: `accessToken`, `user`, `permissions`, `role`, `loginMethod`, `sessionStatus`. Don't add a module-specific field here (a platform-wide shared field like `tenantId` is different — see "1 Open/Closed point that will be costly" below, still not added because there's no consumer yet). |
| `auth/authApi.ts`   | `createBaseQueryWithReauth(strategy)` — the FIXED mutex-against-race-condition + 401-retry-chain mechanism, shared by EVERY `AuthStrategy` (see `auth/authApi.test.ts` — has a real red/green test confirming a real bug if the mutex is removed). NO module may re-implement this logic itself.          |
| `store/baseApi.ts`  | The root RTK Query API, `endpoints: () => ({})` — always empty.                                                                                                                                                                                                                                           |
| `store/index.ts`    | `makeStore()` has exactly 3 fixed reducers: `auth`, `baseApi` and `sessionApi` (the same-origin session route, see §4b).                                                                                                                                                                                  |

## What's OPEN (extensible from outside, without touching code here)

### 1. Adding Redux state of your own for your module

Use `makeStore()`/`StoreProvider`'s `extraReducers` parameter — **do not** edit
`store/index.ts`:

```ts
// apps/<module>/app/providers.tsx ("use client")
import { StoreProvider } from "@archetype/core";
// modules/<module>/store/reducers.ts: export const YOUR_MODULE_REDUCERS = { your: yourReducer };
import { YOUR_MODULE_REDUCERS } from "@/modules/<module>";

export function Providers({ children }: { children: React.ReactNode }) {
  return <StoreProvider extraReducers={YOUR_MODULE_REDUCERS}>{children}</StoreProvider>;
}
```

The same object types the module's `store/hooks.ts` (`InferRootState<typeof
YOUR_MODULE_REDUCERS>`, see `docs/HOWTO.md` §2), so store and types can't drift.

⚠️ **Required**: `providers.tsx` must have `"use client"` and live in its own file —
**never** call `StoreProvider` directly in `layout.tsx` (a Server Component) — a reducer
(a function) doesn't serialize across the RSC boundary, Next.js will fail the build for
real. See the real, verified example at `apps/it-ticket/app/providers.tsx`.

### 2. Adding an API endpoint of your own for your module

Use `baseApi.injectEndpoints()` — **do not** create your own `createApi()`:

```ts
// modules/<module>/store/yourApi.ts
import { baseApi } from "@archetype/core";

const yourApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSomething: builder.query<SomeType, void>({ query: () => "/something" }),
  }),
});

export const { useGetSomethingQuery } = yourApi;
```

Show errors through `getApiErrorKind(error)` (`unauthorized` / `forbidden` / `notFound` /
`unavailable` / `unknown`) mapped to your own messages with a
`Record<ApiErrorKind, MessageKey>` - and give `forbidden` its own "no access" text (see
`apps/it-ticket/modules/it-ticket/components/TicketList.tsx`).

### 3. Reading login state

Use `useAuth()` — works in EVERY app regardless of that app's `RootState` (no need to
know that app's full real `RootState`):

```ts
import { useAuth } from "@archetype/core";
const { accessToken, user, permissions } = useAuth();
```

### 4. Login methods (SSO and/or password) — toggled by `NEXT_PUBLIC_AUTH_METHODS`

The backend has 2 real login methods (verified against `archetype-intranet-new`,
2026-12-07): **SSO** (Azure AD, for `Employee`/`Contractor` accounts) and **password**
(for `External` accounts). **OTP does not exist on the backend** — don't build it.

- `auth/authMethod.ts` — `authMethods` (the enabled subset of `"sso" | "password"`, in
  display order, parsed by `parseAuthMethods()` from `NEXT_PUBLIC_AUTH_METHODS` =
  `"sso,password"` (both, the default) | `"sso"` | `"password"`, set in
  `environments.config.ts`; typo or empty list = build fails). Keep `"sso"` in sync by
  hand with the backend's `AZURE_SSO_ENABLED`. The login page shows one form per
  enabled method, separated by an "or" divider.
- `auth/authSession.ts` — `sessionApi`: `useLoginMutation()` (password),
  `getSsoStartUrl()` + `useExchangeSsoMutation()` (SSO), `useLogoutMutation()`. Each
  dispatches `setCredentials`/`clearCredentials` itself.
- Both methods yield the SAME token pair, so after sign-in everything goes through the
  ONE `jwtBearerStrategy` — the toggle is NOT a second `AuthStrategy`.
- **All `/api/auth/*` Laravel paths are UNCONFIRMED** (`auth/authApiBase.ts`, tickets
  `IAM/002` + `IAM/003` in the backend repo).

### 4b. Where the tokens live — the session (Token-Mediating Backend, RFC 10017 §6.2)

The browser NEVER talks to Laravel's login/refresh/logout. It talks to the shell's own
same-origin route `POST /api/session/[action]` (`apps/shell/app/api/session/[action]/
route.ts`, a few lines), whose logic is `handleSessionRequest` in
`auth/server/sessionHandler.ts` (exported from `@archetype/core/server`):

- **Refresh token**: only in the `__Host-archetype-rt` cookie (`HttpOnly; Secure;
SameSite=Strict; Path=/`) — no JavaScript can read it, never in Redux or a JSON body.
- **Access token**: in Redux memory (`auth.accessToken`) for the browser, plus a SEALED
  copy (AES-256-GCM, `auth/server/sealedToken.ts`) in the `__Host-archetype-at` cookie,
  only so Server Components can call the API through `serverFetch()`. Same cookie flags;
  set and cleared together with the refresh cookie; never outlives the token.
- **Cross-zone**: every zone is the same origin, so after a cross-zone full page load
  `<SessionBootstrap/>` (mounted once in each app's `providers.tsx`) calls
  `refreshSession()` and the cookie restores the session — no re-login.
  `auth.sessionStatus` is `"unknown"` until that resolves (don't flash a login form).
- **`refreshSession()`** (`auth/sessionClient.ts`) is the ONLY refresh entry point
  (bootstrap + 401 recovery): Web Lock across tabs/zones + one in-flight request per tab.
- **CSRF**: static `x-archetype-session: 1` header + `Origin` check + `SameSite=Strict`.
- **Config**: `AUTH_REFRESH_TOKEN_TTL_SECONDS` (server-only, read per request, default
  7200 — temporary until the backend confirms, ticket `IAM/003`), set in
  `environments.config.ts` -> generated `.env.example`.
- **Contract** (paths, header names, payload schema) lives in ONE file both halves
  import: `auth/sessionContract.ts`. Shared test fixtures: `auth/testing/fixtures.ts`.

#### Operational notes — read before deploying or debugging the session

- **`AUTH_COOKIE_SECRET`** (server-only secret, generated into `.env.example` EMPTY):
  - set it in EVERY app's container with the SAME value — the shell seals the cookie,
    the other zones (it-ticket, ...) open it. Different values = SSR silently anonymous;
  - at least 32 characters (`openssl rand -base64 32`); too short = session route throws;
  - rotate with `new,old` (comma list: the first seals, all are tried when opening);
    drop `old` once the longest token lifetime has passed;
  - unset = no sealed cookie, Server Components fetch anonymously (one warning logged).
- **`AUTH_TRUSTED_PROXY_HOPS`** (default 1 = Traefik only): must equal the number of
  proxies that append to `X-Forwarded-For`. Too low = per-IP login throttling counts a
  proxy's IP for everyone; too high = no client IP forwarded.
- **4096-byte cookie limit**: if the sealed cookie would exceed it (a very large JWT),
  it is not set and an error is logged — SSR then falls back to anonymous. Check the
  logs for "Sealed access-token cookie exceeds 4096 bytes".
- **First load from another site** (link in an email, Teams, another domain):
  `SameSite=Strict` cookies aren't sent on that navigation, so the first server render
  uses `fallback` and the client-side hook loads the data. Expected, not a bug.
- **`NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN`** (build-time, default `true`): whether signed-in
  pages send an anonymous visitor to `/login`. `false` only for local UI work without a
  backend; the backend authorizes every call either way.
- **`AUTH_COOKIE_SECRET_FILE`**: the secret can also come from a mounted file (Docker
  secret `auth_cookie_secret`, wired in `infra/swarm/*.yml`) - preferred in production;
  setting both it and `AUTH_COOKIE_SECRET` is an error. Read once per process: rotating
  it needs a restart.
- **Sidebar vs. permissions (`useGrantedMenuPaths()`)**: `/me/menu` loaded = show exactly
  the granted pages; `401`/`403` = only home + the current page; unavailable (`404`, 5xx,
  network - the backend has no `/me/menu` yet, IAM/002) = every page. Hiding a link is UX
  only; the backend authorizes every call, and a module shows its own "no access"
  message on a 403 (`getApiErrorKind()` -> `"forbidden"`).
- **`CSP_IMG_SRC` / `CSP_CONNECT_SRC` / `CSP_FRAME_SRC`** (runtime, space-separated
  origins): the only way to widen the CSP per deployment - e.g. the avatar host (img,
  https), a WebSocket endpoint (connect, https/wss), Cloudflare Turnstile (`frame`,
  `https://challenges.cloudflare.com`, needed by `useCaptcha`). A path, wildcard, `http:`
  or `;` fails every request loudly (`parseCspSources()`).
- **`ZONE_URL_<MODULE>`** (shell, runtime): the module's origin. The generated
  `infra/swarm/shell.yml` defaults it to the module's service; the generated
  `zoneOrigin()` (`apps/shell/zone-routes.generated.js`) accepts only a bare http(s)
  origin and, in production, refuses an unset value - either way the shell answers 503
  for that module instead of forwarding requests (and cookies) somewhere unexpected.
  `next dev` falls back to the module's local port.
- **Backend outage = sign-in page**: a refresh that can't reach the backend leaves the
  session `anonymous`, so the page goes to `/login`; the refresh cookie is kept, and the
  next load after recovery restores the session and returns to the page.
- **Not yet verified end to end** against a real backend (login -> sealed cookie ->
  SSR with Bearer): the Laravel `/api/auth/*` routes are still unconfirmed (IAM/002,
  IAM/003). Covered by unit tests only — verify on staging once the backend is live.

### 4c. Showing dates — `datetime/` (the only place dates are formatted)

Every module shows dates through this module; ESLint blocks the raw APIs elsewhere
(`.claude/rules/general.md` #13 has the do/don't list).

- `constants.ts` — `DATE_TIME_PRESETS` (every display format, by name),
  `CALENDAR_DATE_PRESETS`, `INTL_LOCALE_TAGS` (`en` → `en-GB`, `vi` → `vi-VN`),
  relative-time units, the shared tick interval. Change a format HERE, not in a screen.
- `parse.ts` — strict `parseInstant()` (RFC 3339 with a zone only) and
  `parseCalendarDate()`/`normalizeCalendarDate()` (`YYYY-MM-DD`; also Laravel's legacy
  midnight-UTC `date` serialization, until backend ticket 6B).
- `formatters.ts` — `createDateFormatter({locale, timeZone})`: pure, cached `Intl`
  formatters; invalid input renders `INVALID_DATE_TEXT`, never "Invalid Date".
- `schemas.ts` — `InstantSchema`, `CalendarDateSchema` for API response fields.
- `useDateFormatter()`, `useNow()` (one shared timer, `null` during SSR/hydration),
  `<FormattedInstant/>`, `<FormattedCalendarDate/>`, `<RelativeTime/>`.
- Time zone: `<LocaleProvider initialTimeZone>` (`@archetype/i18n`) holds it, seeded by
  `getRequestTimeZone()` (cookie → `NEXT_PUBLIC_DEFAULT_TIME_ZONE`); `<TimeZoneSync/>`
  (mounted next to `<SessionBootstrap/>`) moves it to the profile zone
  (`SessionUser.timeZone`, backend ticket 7) or, on a first visit, the browser's.
  Server and first client render use the same zone, so dates never cause a hydration
  mismatch.

### 5. Adding a genuinely different auth strategy (API key, a separate backend...)

Only for a mechanism with a DIFFERENT credential shape — not for SSO vs password (see
§4). Write a new `AuthStrategy` (see `auth/authStrategy.ts`), call
`createBaseQueryWithReauth(yourNewStrategy)` for that module's OWN `baseApi`/
`createApi()` — **do not** edit `jwtBearerStrategy` or the mutex/retry logic in
`authApi.ts` (those 2 are shared by every strategy, including a new one):

```ts
// modules/<module>/store/ssoAuthApi.ts
import { createBaseQueryWithReauth } from "@archetype/core";
import type { AuthStrategy } from "@archetype/core";

const ssoStrategy: AuthStrategy = {
  prepareHeaders(headers, state) {
    /* attach your SSO credential */ return headers;
  },
  async refresh(rawBaseQuery, api) {
    /* your SSO refresh logic */ return true;
  },
};

export const baseQueryForSso = createBaseQueryWithReauth(ssoStrategy);
```

Right now there's exactly 1 implementation (`jwtBearerStrategy`, used by the shared
`baseApi`) — no module needs a different strategy yet, write this part when it's
ACTUALLY needed, not ahead of time.

## Public surface — 3 entry points

- **`@archetype/core`** (`index.ts`) — the surface for EVERYWHERE (both Client and
  Server Components).
- **`@archetype/core/server`** (`server.ts`) — a surface JUST for Server Components,
  `serverFetch()`, `getRequestLocale()`, `getRequestTimeZone()`, the session route
  handler. Guarded by `import "server-only"`: importing it from a Client Component
  fails the build.
- **`@archetype/core/proxy`** (`proxy.ts`) — for each app's `proxy.ts` (Next.js Proxy):
  `createAppProxy({ publicPaths })` = the optimistic sign-in redirect + the per-request
  nonce CSP; `checkSignIn()` for a proxy that also routes elsewhere (the shell).

**Why split, instead of merging into `index.ts`:** `serverFetch()` imports
`next/headers` (only usable in a Server Component). `index.ts` is also imported by
Client Components (`StoreProvider`, `useAuth`... in `apps/*/app/providers.tsx`, which
have `"use client"`). Next.js's bundler STATICALLY analyzes a Client Component's entire
module graph — if `next/headers` shows up ANYWHERE in that graph (even if nobody
actually calls `serverFetch()`), the build really FAILS
(`You're importing a module that depends on "next/headers"... Client Component Browser`).
A single barrel export mixing server-only code with client-usable code only works as
long as NONE of its exports need a server-only API — the moment one does, splitting
becomes mandatory.

All three are declared in `package.json`'s `exports` map, so they are the ONLY paths that
resolve at all: a deep import (`@archetype/core/auth/authSlice`...) fails module
resolution, not just ESLint (`noDeepImportArchetype` in
`packages/eslint-config/boundaries.js` stays as the earlier, clearer error). Every
internal package has an `exports` map the same way.

## `api-client/apiBaseUrl.ts` — validates `NEXT_PUBLIC_API_BASE_URL` independently

`authApi.ts` reads `NEXT_PUBLIC_API_BASE_URL` through this file (self-validated with Zod:
`z.string().url()` restricted to `http:`/`https:`, NOT reading `process.env` directly) —
`packages/core` cannot import any specific app's already-validated `env.ts` (the
dependency direction only goes app → core, never the reverse), so it validates this one
variable itself, using the same rule as `@archetype/env-schema`'s `httpUrlSchema`,
instead of blindly trusting `process.env`. (http is accepted for a local backend in
`.env.local`; the committed default in `environments.config.ts` must be https.)

> This package used to also have `api-client/httpClient.ts` — a fetch wrapper for
> places an RTK Query hook couldn't be used (a Server Component, a script...). It was
> REMOVED (2026-11-26) because 0 app used it for real, and it wasn't equivalent to RTK
> Query (no 401 retry, didn't call `/auth/refresh`) — keeping an abstraction nobody
> used, whose API shape had never been proven correct, was more risk than benefit.
> Server Components now fetch through `serverFetch()` (`@archetype/core/server`),
> written together with its first real consumer (`apps/it-ticket/app/page.tsx`) — do
> the same for any other non-RTK-Query fetch: build it with its first consumer, not
> ahead of the need.

## A real gotcha already hit: `@types/node` must be declared in EVERY package, it can't be borrowed

`packages/core` uses `process.env.NEXT_PUBLIC_API_BASE_URL` (in
`api-client/apiBaseUrl.ts`). Confirmed by a real error: **even though `packages/core`
declares `@types/node` in its own `devDependencies`, any OTHER package that imports
`@archetype/core` and runs its own `tsc --noEmit` (e.g. `packages/shared`) still gets
`TS2580: Cannot find name 'process'`** if that package doesn't declare its own
`@types/node`.

**Why:** pnpm's strict mode creates a separate `node_modules/@types` for each package.
TypeScript resolves a global ambient type (the `types` field) by walking UP from the
location of the `tsconfig.json` of THE PACKAGE ACTUALLY RUNNING `tsc`, not from the
location of the source file being type-checked — so "borrowing" `@types/node` through a
dependency (`@archetype/core`) **does not work**.

**Rule for every future module:** any package/app that runs its own `tsc --noEmit`
(has a `type-check` script in `package.json`) AND imports `@archetype/core` (or any
package that uses `process.env`) must add its own `"@types/node": "^24"` to its own
`devDependencies` — even if that package doesn't directly use `process` itself.

## 1 remaining Open/Closed point that will be COSTLY to fix later — know this upfront, don't be surprised

> ✅ **Multi-auth-strategy is handled (2026-11-26)**: `authApi.ts` is now
> `createBaseQueryWithReauth(strategy)` taking an `AuthStrategy` (see "5. Adding a genuinely
> different auth strategy" above) — adding a 2nd strategy no longer requires editing
> this file. This refactor changed 0 behavior (verified: the old race-condition test
> still passes unchanged + a fresh red/green pass to be sure).

**Multi-tenant SaaS** is still NOT handled, deliberately: `auth/authSlice.ts` (FIXED)
has no `tenantId`/`organizationId` field. If needed, this file must be edited directly.
Currently NOT needed (Archetype Group is 1 company, not a multi-tenant SaaS) — **don't
add this field before there's a real consumer**, since a field nobody reads is exactly
dead code (the same anti-pattern this project has cleaned up multiple times already:
`ticketSlice.statusFilter`, `httpClient`...). When it's genuinely needed: add
`tenantId: string | null` to `AuthState` + `initialState`, AT THE SAME TIME as the first
real consumer that reads that field — not before.

## Existing tests — run before changing anything

```bash
pnpm --filter @archetype/core run test         # authSlice, authApi (incl. the race condition), authSession, authMethod, ...
pnpm --filter @archetype/core run type-check
```

If you edit `authApi.ts`, you must keep the test "refreshes ONCE even when 3 requests hit
401 at the same time" (`auth/authApi.test.ts`) passing — this test guards against the exact
concurrency bug that really happened when this package was first written.

## Related

- Root `CLAUDE.md` "Known pending item" — the backend's refresh-token rotation grace
  period (IAM/001) is still unconfirmed.
- `docs/adr/` (the overall decision log) — records major architecture decisions related
  to this package as they happen.
