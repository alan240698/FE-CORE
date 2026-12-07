---
description: Repo-wide rules that apply to every file, regardless of path
paths: ["**/*"]
---

# General rules — applies everywhere in `archetype-frontend`

These are the terse, enforceable form of `docs/HANDBOOK.md`. If a rule here needs
justification, the handbook has the "why" + real example; don't duplicate that here.

1. **Rule-of-2**: don't create a component/hook/utility/constant "in case it's needed
   later." Wait for ≥2 real consumers, or 1 consumer with genuinely complex logic that
   needs isolated testing. This repo has deleted 2 speculative abstractions already
   (`ticketSlice.statusFilter`, `httpClient`) — don't reintroduce the pattern.
2. **Every `@archetype/*` package's public surface is its `index.ts`** (named exports
   only, never `export *`). Never import deep into another package's internals —
   ESLint blocks this (`packages/eslint-config/boundaries.js`), don't disable the rule
   locally to work around it.
3. **UI text always goes through `@archetype/i18n`'s `createMessages()`** — never
   hardcode a Vietnamese (or English) string directly in JSX.
4. **Data from the Laravel backend is validated with Zod at the boundary** — never a
   bare `as T` cast. Use `parseApiResponse()` (client-side `transformResponse`) or
   `serverFetch()`'s required `schema` param (Server Components).
5. **Never give a `NEXT_PUBLIC_*` env read a hardcoded literal fallback**
   (`process.env.NEXT_PUBLIC_X ?? "literal"`) — import the real default/value from
   `environments.config.ts`/`feature-flags.config.ts` instead. **ESLint-enforced**
   (`no-hardcoded-env-fallback.js`) — found as a real bug twice (CSP's `connect-src`,
   a feature flag default), both only "kept in sync" by a comment, which enforces
   nothing.
6. **`strict: true` + `noUncheckedIndexedAccess: true` are mandatory** (inherited from
   `packages/tsconfig/base.json` — don't override them locally). **No `any`** without a
   comment explaining the root cause — the one accepted exception today is
   `packages/env-schema/index.ts`'s `as never` (a 3rd-party library's branded-key
   type, explained in a 15-line comment). A new `any`/`as any`/`as unknown as` needs
   the same bar: a documented, specific reason, not "to make the error go away."
   `import type { X }` always on its own line — never mixed into a value import
   (`import { type X, y }`).
7. **Don't add `useMemo`/`useCallback`/`memo()` without a real profiling result**
   showing a re-render cost. This repo already measured 0 unnecessary re-renders with
   React's `<Profiler>` API at its current scale — don't optimize on a hunch.
8. **New module/app: always `pnpm exec tsx scripts/create-module.ts <name>`.** Never
   hand-create `apps/<name>/` — the scaffold wires env validation, lint, test runner,
   basePath, `robots.txt`/`not-found.tsx`/`lang="vi"` correctly from the start.
9. **`catch` blocks must bind and log the error** (`catch (err) { console.error(err);
... }`) unless there's a documented reason to swallow it silently.
10. Commit messages: Conventional Commits, **subject fully lowercase** (commitlint
    blocks sentence-case/upper-case), body lines ≤100 chars.
11. **Before adding a new npm dependency**, check whether an existing dependency or a
    native Web/Node/React API already covers the need (see
    `audit-dependency-build-2026-11-27.md` — `clsx`+`tailwind-merge` were deliberately
    KEPT over a hand-written alternative because rewriting already-tested logic to save
    a small install was judged not worth the risk). Declare it directly in the
    consuming package's own `package.json` — never borrow a transitive dependency
    (pnpm strict mode blocks this — see rule 12 below for the exact failure mode this
    causes).
12. **Any package/app that imports `@archetype/core` (directly or transitively) and
    runs its own `tsc --noEmit` must declare its own `@types/node` in its own
    `devDependencies`** — pnpm's strict mode means this cannot be borrowed through a
    dependency even if that dependency already declares it itself. This is a real,
    previously-hit build failure (`TS2580: Cannot find name 'process'`), not a
    theoretical one — see `packages/core/CLAUDE.md`'s "A real gotcha already hit" section.
13. **Dates and time zones: always through `@archetype/core`'s datetime module** — never
    format, parse or validate a date by hand. **ESLint-enforced**
    (`packages/eslint-config/datetime.js` + the date-library ban in `boundaries.js`):
    `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat`, `toLocale*String`,
    `getTimezoneOffset`, `z.string().datetime()` and moment/dayjs/luxon/date-fns are
    blocked outside `**/datetime/**`.
    - **Show** a moment in time: `<FormattedInstant value preset />`, `<RelativeTime />`;
      a calendar date (birthday, leave day): `<FormattedCalendarDate />`. Anything else
      (a string for an attribute, a CSV): `useDateFormatter()` in a Client Component,
      `getRequestDateFormatter()` (`@archetype/core/server`) in a Server Component.
    - **Pick a named preset** (`DATE_TIME_PRESETS`: `date`, `dateTime`, `time`, …) —
      a new way of showing dates is a new preset there, never an ad-hoc format.
    - **Validate API fields** with `InstantSchema` (RFC 3339 WITH a zone) or
      `CalendarDateSchema` (`YYYY-MM-DD`, never converted to a zone).
    - **Never `new Date(apiString)`** for display: a string without a zone is read in
      the zone of whatever machine runs it, and `"07/12/2026"` becomes 12 July. Use
      `parseInstant()` / `parseCalendarDate()`, which reject ambiguous input.
    - **The viewer's zone** = profile zone (backend ticket 7) → saved cookie → browser →
      `NEXT_PUBLIC_DEFAULT_TIME_ZONE`, resolved by `getRequestTimeZone()` (server) and
      `<TimeZoneSync/>` (client) — never pick one yourself.
