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

| File                | Fixed role                                                                                                                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auth/authSlice.ts` | Exactly 1 state: `accessToken`, `user`, `permissions`. Don't add a module-specific field here (a platform-wide shared field like `tenantId` is different — see "1 Open/Closed point that will be costly" below, still not added because there's no consumer yet).                                |
| `auth/authApi.ts`   | `createBaseQueryWithReauth(strategy)` — the FIXED mutex-against-race-condition + 401-retry-chain mechanism, shared by EVERY `AuthStrategy` (see `auth/authApi.test.ts` — has a real red/green test confirming a real bug if the mutex is removed). NO module may re-implement this logic itself. |
| `store/baseApi.ts`  | The root RTK Query API, `endpoints: () => ({})` — always empty.                                                                                                                                                                                                                                  |
| `store/index.ts`    | `makeStore()` has exactly 2 fixed reducers: `auth` + `baseApi`.                                                                                                                                                                                                                                  |

## What's OPEN (extensible from outside, without touching code here)

### 1. Adding Redux state of your own for your module

Use `makeStore()`/`StoreProvider`'s `extraReducers` parameter — **do not** edit
`store/index.ts`:

```ts
// apps/<module>/app/providers.tsx ("use client")
import { StoreProvider } from "@archetype/core";
import { yourReducer } from "../modules/<module>/store/yourSlice";

export function Providers({ children }: { children: React.ReactNode }) {
  return <StoreProvider extraReducers={{ yourKey: yourReducer }}>{children}</StoreProvider>;
}
```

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

### 3. Reading login state

Use `useAuth()` — works in EVERY app regardless of that app's `RootState` (no need to
know that app's full real `RootState`):

```ts
import { useAuth } from "@archetype/core";
const { accessToken, user, permissions } = useAuth();
```

### 4. Adding a different auth strategy (SSO/SAML, API key...) for one specific module

Write a new `AuthStrategy` (see `auth/authStrategy.ts`), call
`createBaseQueryWithReauth(yourNewStrategy)` for that module's OWN `baseApi`/
`createApi()` — **do not** edit `cookieJwtStrategy` or the mutex/retry logic in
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

Right now there's exactly 1 implementation (`cookieJwtStrategy`, used by the shared
`baseApi`) — no module needs a different strategy yet, write this part when it's
ACTUALLY needed, not ahead of time.

## Public surface — 2 entry points, not 1

- **`@archetype/core`** (`index.ts`) — the surface for EVERYWHERE (both Client and
  Server Components).
- **`@archetype/core/server`** (`server.ts`) — a surface JUST for Server Components,
  currently only `serverFetch()`.

**Why split into 2, instead of merging into `index.ts`:** `serverFetch()` imports
`next/headers` (only usable in a Server Component). `index.ts` is also imported by
Client Components (`StoreProvider`, `useAuth`... in `apps/*/app/providers.tsx`, which
have `"use client"`). Next.js's bundler STATICALLY analyzes a Client Component's entire
module graph — if `next/headers` shows up ANYWHERE in that graph (even if nobody
actually calls `serverFetch()`), the build really FAILS
(`You're importing a module that depends on "next/headers"... Client Component Browser`).
A single barrel export mixing server-only code with client-usable code only works as
long as NONE of its exports need a server-only API — the moment one does, splitting
becomes mandatory.

`@archetype/core/server` is a DELIBERATE exception in the ESLint boundaries
(`packages/eslint-config/boundaries.js`'s `noDeepImportArchetype`) — it IS a clearly
named public surface, not a deep import into an internal file. Never deep-import any
other way (`@archetype/core/auth/authSlice`...) — the rule still correctly blocks every
other case.

## `api-client/apiBaseUrl.ts` — validates `NEXT_PUBLIC_API_BASE_URL` independently

`authApi.ts` reads `NEXT_PUBLIC_API_BASE_URL` through this file (self-validated with Zod
`z.string().url()`, NOT reading `process.env` directly) — `packages/core` cannot import
any specific app's already-validated `env.ts` (the dependency direction only goes
app → core, never the reverse), so it validates this one variable itself, using the
same rule as `@archetype/env-schema`, instead of blindly trusting `process.env`.

> This package used to also have `api-client/httpClient.ts` — a fetch wrapper for
> places an RTK Query hook couldn't be used (a Server Component, a script...). It was
> REMOVED (2026-11-26) because 0 app used it for real, and it wasn't equivalent to RTK
> Query (no 401 retry, didn't call `/auth/refresh`) — keeping an abstraction nobody
> used, whose API shape had never been proven correct, was more risk than benefit (see
> `audit-nextjs-core-principal-architect-2026-11-26.md`, repo `archetype-intranet-new`,
> finding D-9). **If fetching from a Server Component is genuinely needed later**: add
> something similar again, but write it AT THE SAME TIME as its first real consumer —
> don't build it ahead of the need.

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
> `createBaseQueryWithReauth(strategy)` taking an `AuthStrategy` (see "4. Adding a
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
pnpm --filter @archetype/core run test         # 7 tests: authSlice + authApi (including the race condition)
pnpm --filter @archetype/core run type-check
```

If you edit `authApi.ts`, you must keep the test "only calls /auth/refresh ONCE even
when 3 requests hit 401 at the same time" passing — this test guards against the exact
concurrency bug that really happened when this package was first written (see
`setup-tu-zero-archetype-frontend.md`).

## Related

- `audit-best-practice-structure.md` §1.5 — the cross-zone race-condition risk for
  token refresh (still needs checking against the Laravel `RefreshTokenService`, not
  yet confirmed).
- `nguyen-tac-code-fe-va-tai-lieu-cho-ai.md` §1.1 — why `CLAUDE.md` is nested per
  package/module.
- `docs/adr/` (the overall decision log) — records major architecture decisions related
  to this package as they happen.
