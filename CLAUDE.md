# archetype-frontend — repo-wide conventions

> Turborepo monorepo for Archetype Group's intranet frontend (Next.js). Backend is a
> separate Laravel repo (`archetype-intranet-new`), not in this repo. Each business
> module (IT Ticket, HRM, ABI...) is its own Next.js app, deployed independently.
>
> **Read this file first.** Then read the nested `CLAUDE.md` inside whichever
> `apps/<name>/` or `packages/<name>/` you're about to work in — this root file covers
> repo-wide rules, the nested ones cover that specific package's own contract.
>
> For the full engineering handbook (component/hook/utility/testing/git conventions, each
> with a rule + why + correct/incorrect example) — `docs/HANDBOOK.md`. For step-by-step
> "how do I do X" (new component/hook/test) — `docs/HOWTO.md`.
>
> **Don't read everything for every task.** Pick the doc(s) that match the task's scope:
>
> | Task touches...                                  | Read                                                                                                                                                              |
> | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | Any new code at all                              | `docs/HANDBOOK.md` §1 (structure/naming) first                                                                                                                    |
> | **Anything inside `packages/core/` at all**      | `packages/core/CLAUDE.md` FIRST, mandatory, not optional — its Open/Closed contract, 3-entry-point split, and `@types/node` gotcha aren't fully in any other file |
> | Redux (slice, RTK Query, selectors)              | `docs/HANDBOOK.md` §7, `.claude/rules/redux.md`, `packages/core/CLAUDE.md`                                                                                        |
> | A custom hook                                    | `docs/HANDBOOK.md` §3, `.claude/rules/components-and-hooks.md`                                                                                                    |
> | A component                                      | `docs/HANDBOOK.md` §2, `.claude/rules/components-and-hooks.md`                                                                                                    |
> | An API call / auth / anything security-sensitive | `docs/HANDBOOK.md` §6+§9, `.claude/rules/api-and-security.md`                                                                                                     |
> | Constants / shared values                        | `docs/HANDBOOK.md` §5                                                                                                                                             |
> | Tests                                            | `docs/HANDBOOK.md` §12, `.claude/rules/testing.md`                                                                                                                |
> | A brand-new module/app                           | `docs/HOWTO.md` §6, run `pnpm run create-module <name>` — never hand-create `apps/<name>/`                                                                        |
> | A new env variable or feature flag               | `docs/HOWTO.md` §7, rule 10/11 below                                                                                                                              |
> | Build, deploy, per-environment values            | `infra/README.md`                                                                                                                                                 |
>
> `.claude/rules/*.md` hold the same rules in short, path-scoped form Claude Code loads
> automatically by file glob — they summarize, not replace, the handbook. `.claude/skills/`
> has step-by-step workflows (`feature-development`, `redux-development`, `code-review`)
> for the repeatable tasks below. `.claude/commands/` has `/feature`, `/redux-review`,
> `/review` for the same workflows invoked directly. **No `.claude/agents/`** — with 1
> business module, rules + skills cover every real need; specialized sub-agents would be
> unused infrastructure (the handbook's "don't build before there's a consumer" rule,
> §2-5). Revisit when ≥3 business modules exist.

## Stack

- **Package manager: pnpm** (via corepack) — never use npm/yarn in this repo.
- **Monorepo: Turborepo** — tasks run via `turbo`, see `turbo.json` for the task graph.
- **Next.js 16, App Router, TypeScript strict + `noUncheckedIndexedAccess`.**
- **Tailwind CSS v4** (CSS-first config, `@theme static` for shared brand tokens).
- **Redux Toolkit + RTK Query** for state/data-fetching, organized as one slice/API per
  module (see `packages/core/CLAUDE.md` for the Open/Closed pattern this relies on).
- **Vitest + React Testing Library + MSW** for tests, **Storybook** for `packages/shared/ui`.

## Commands

```bash
pnpm install              # always run from repo root (Node 24 from .nvmrc, engine-strict)
pnpm run dev              # turbo run dev: type-check + lint each app first, then
                          # shell on :3000 and it-ticket on :3101 (PORT overrides)
pnpm run build            # turbo run build
pnpm run lint             # turbo run lint
pnpm run type-check       # turbo run type-check (apps: next typegen && tsc --noEmit)
pnpm run test             # turbo run test
pnpm run type-check:root  # root *.config.ts, config/ and scripts/ (outside turbo)
pnpm run test:root        # their tests (node:test via tsx)
pnpm run generate-infra   # regenerate .env.example, Dockerfiles, stacks, zone routes
pnpm run generate-infra:check  # fails if a generated file is stale (CI gate)
pnpm run depcruise        # dependency direction + circular dependencies
pnpm run create-module <name>  # scaffold a new module app (see CONTRIBUTING.md)

# Scope a command to one package (a direct dev server skips the lint/type-check gate):
pnpm --filter @archetype/it-ticket run dev
pnpm --filter @archetype/it-ticket run build
pnpm --filter @archetype/core run test
pnpm --filter @archetype/shared run storybook   # :6006
```

Running locally needs each app's `apps/<app>/.env.local` (copy `.env.example`, then set
the real `NEXT_PUBLIC_API_BASE_URL`) - see rule 10 below and `CONTRIBUTING.md`.

## Repo structure

```
apps/<module>/        - one Next.js app PER business module, independently deployable
  modules/<module>/   - that module's own business logic (domain/, store/, components/)
  app/providers.tsx   - "use client" wrapper for StoreProvider (see note below)
  proxy.ts            - Next.js Proxy: createAppProxy() from @archetype/core/proxy (sign-in redirect + nonce CSP)
packages/core/        - shared auth/session/store/API foundation - Open/Closed, read its CLAUDE.md
packages/shared/      - shared UI (ui/{atoms,layout,overlays,data-display,feedback,utils}/, shadcn-style file naming, Storybook), WorkspaceChrome, pure-React hooks
packages/i18n/        - locale messages (createMessages/pickMessages), LocaleProvider
packages/test-utils/  - renderWithProviders and other test helpers
packages/eslint-config/   - shared ESLint rules (architecture boundaries)
packages/tailwind-config/ - shared brand tokens (Archetype Group design system)
packages/next-config/     - shared Next.js config base, withBaseConfig() (output: standalone, security headers except CSP)
packages/env-schema/      - env var validation (@t3-oss/env-nextjs + Zod)
packages/tsconfig/        - shared tsconfig bases
modules.config.ts         - which modules exist and how each is routed (internal/standalone)
environments.config.ts    - every env value's committed default (rule 10)
feature-flags.config.ts   - feature flag defaults (rule 11)
config/schemas.ts         - shared zod schemas validating the three root configs
scripts/                  - generate-infra, create-module, print-env, run-e2e, dev-with-port
infra/swarm/<app>.yml     - generated Docker Swarm stacks (deploy steps: infra/README.md)
```

## Rules that apply everywhere in this repo

1. **Every module's public surface is its `index.ts` — named exports only, never
   `export *`** (barrel files with `export *` have a real performance cost). Every
   internal package declares its entry points in its `package.json` `exports` map
   (`@archetype/core` has three: `.`, `./server`, `./proxy`). Never import deep into
   another package/module's internals; ESLint boundaries
   (`packages/eslint-config/boundaries.js`) enforce this.
2. **`domain/` folders are pure business logic — no React, no Next.js imports.**
   Enforced by the same ESLint config. Testable with plain Vitest, no rendering needed.
3. **Never hardcode internal paths** (`<a href="/...">`, `<img src="/...">`) — always use
   `<Link>`/`<Image>`/router APIs. Enforced by `no-hardcoded-paths.js`. This matters
   because `basePath` does not auto-apply to hand-written paths, and some modules may
   later be promoted to their own domain (no `basePath` at all — the `standalone` zone
   in `modules.config.ts`).
4. **A Server Component (the default in `layout.tsx`) cannot pass a function
   (e.g. a reducer) as a prop to a Client Component.** Every app that needs its own
   Redux reducer MUST have a dedicated `app/providers.tsx` (`"use client"`) that
   imports and uses that reducer itself — never call `StoreProvider` with a reducer
   prop directly from `layout.tsx` (the build fails). See
   `apps/it-ticket/app/providers.tsx` for the working example.
5. **RTK Query is tested with MSW (mocking the network), never by mocking the Redux
   store** — `redux-mock-store` does not work with RTK Query (no real reducer present).
6. **Any package/app that runs its own `tsc --noEmit` and imports code using
   `process.env` (directly or via a dependency like `@archetype/core`) must declare
   its own `@types/node` devDependency.** pnpm's strict mode means this cannot be
   borrowed through a dependency, even if that dependency already declares it itself.
7. **`cacheComponents`/`partialPrefetching` (Next.js 16 Cache Components / PPR) are
   intentionally disabled in every app's `next.config.ts`.** They conflict with Redux
   Toolkit's dev middleware (`immutableCheck` calls `Math.random()`, forbidden during
   static prerender) and provide little value for an internal, behind-auth dashboard.
8. **Any app using `packages/shared/ui` must add
   `@source "../../../packages/shared/**/*.{ts,tsx}";` to its `globals.css`** —
   Tailwind does not scan outside an app's own directory by default.
9. **Keep `packages/core` closed to per-module edits — extend it, don't modify it.**
   See `packages/core/CLAUDE.md` for the full Open/Closed contract (what's fixed, what's
   extensible, with verified working examples).
10. **Shared `NEXT_PUBLIC_*` values live in ONE place: `environments.config.ts`** (Zod,
    same SSOT philosophy as `modules.config.ts`, but for env VALUES instead of
    routing). `scripts/generate-infra.ts` generates every app's `apps/<app>/.env.example`
    AND (`scripts/print-env.ts`) what CI loads from it — never hand-edit a generated
    `.env.example` or hardcode the value a 4th time somewhere else; change
    `environments.config.ts` and re-run `pnpm run generate-infra`.
    - Copy the generated `.env.example` to `.env.local` (never commit `.env.local`) to
      run locally, and set the real `NEXT_PUBLIC_API_BASE_URL` there (an http URL is
      accepted locally; only the committed value must be https). For UI work without a
      backend, `apps/<app>/.env.development.local` may set
      `NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN=false` (read by `next dev` only, never by a build).
    - `NEXT_PUBLIC_*` values are compiled into the bundle, so **an image belongs to one
      environment**: each environment builds its own image with its own `--build-arg`s.
      There are no committed per-environment `.env.<stage>` files.
    - Server-only runtime values (`AUTH_REFRESH_TOKEN_TTL_SECONDS`,
      `AUTH_TRUSTED_PROXY_HOPS`, `CSP_IMG_SRC`/`CSP_CONNECT_SRC`/`CSP_FRAME_SRC`) and the
      `AUTH_COOKIE_SECRET` secret (`AUTH_COOKIE_SECRET_FILE` in Swarm, from a Docker
      secret) are also declared in `environments.config.ts` and read at runtime (the
      `CSP_*` ones once per server start) — change them per deployment, no rebuild.
      Cloudflare Turnstile (`useCaptcha`) needs
      `CSP_FRAME_SRC=https://challenges.cloudflare.com`.
    - The shell also needs `ZONE_URL_<MODULE>` (e.g. `ZONE_URL_IT_TICKET`) for every
      internal module at runtime: the generated `infra/swarm/shell.yml` defaults it to
      the module's service (`http://it-ticket-web:3000`), a deployment may override it
      with any bare http(s) origin, and the shell's generated `zoneOrigin()` answers 503
      for anything else - or for an unset value in production (`next dev` falls back to
      the module's local port, e.g. `http://localhost:3101`). Only internal modules are
      proxied by the shell: a standalone module has its own origin and never receives
      the shell's cookies.
    - **No real host is committed** (security): `NEXT_PUBLIC_API_BASE_URL` defaults to
      the placeholder `https://api.example.com`, and examples/tests use `example.com`.
      Each deployment supplies the real values:
      `docker build --build-arg NEXT_PUBLIC_API_BASE_URL=<api url>` (the generated
      Dockerfile fails without it - the list is `DEPLOYMENT_BUILD_ARGS`), and
      `REGISTRY=<host> IMAGE_TAG=<tag> docker stack deploy` (the generated stacks refuse
      to deploy without them; the optional `STACK_SETTINGS` variables - Traefik
      entrypoint/cert resolver/network, replicas, CPU/memory - default per stack).
      Locally, put the real API URL in `.env.local`. Per-environment build/deploy steps:
      `infra/README.md`.
    - Every value is validated by the shared schemas in `config/schemas.ts` (https API
      base, CSP origin lists, module names/domains, NEXT_PUBLIC_ only for public values,
      secrets always committed empty, no quotes/`$`/line breaks that could inject into a
      generated file). Reuse those schemas for a new variable instead of a bare
      `z.string()`.
    - A missing/invalid value fails the build IMMEDIATELY (Zod, via
      `packages/env-schema` and `packages/core/api-client/apiBaseUrl.ts`) — this is
      intentional fail-fast behavior, not a bug to work around.
    - **Never give a `NEXT_PUBLIC_*` env read a hardcoded literal fallback**
      (`process.env.NEXT_PUBLIC_X ?? "some value"`) — it silently duplicates a value
      `environments.config.ts`/`feature-flags.config.ts` already owns. Either read it
      with no fallback (fail-fast, like `apiBaseUrl.ts`) or import the real
      default/value and reference that identifier.
      Enforced by ESLint (`no-hardcoded-env-fallback.js`) — a literal fallback here is a
      lint error, not just a style nit.
11. **Feature flags: `feature-flags.config.ts`** (root, same SSOT role as
    `environments.config.ts` — generated into every app's `.env.example` the same way).
    Only add a flag TOGETHER with its first real consumer (a real conditional + a test
    covering both states) — see `apps/it-ticket/modules/it-ticket/featureFlags.ts` +
    `TicketList.test.tsx` for the reference pattern (re-validate the env var at the
    point it's read via Zod, same precedent as `apiBaseUrl.ts`, rather than trusting a
    cached value). A flag with no real consumer is dead code, not infrastructure.

## Known pending item — not yet resolved, do not assume otherwise

**Auth routes (backend ticket IAM/002, highest priority).** The browser never calls
Laravel's login/refresh itself: it calls the shell's same-origin
`POST /api/session/{login,sso-exchange,refresh,logout}`
(`packages/core/auth/server/sessionHandler.ts`, mounted at
`apps/shell/app/api/session/[action]/route.ts`), and `refreshSession()`
(`packages/core/auth/sessionClient.ts`) is the only client refresh entry point. That
handler calls Laravel server-to-server at an ASSUMED generic `/api/auth/*`
(`packages/core/auth/authApiBase.ts`), modeled on DML's real `api/dml/auth/*` contract.
The generic route is NOT confirmed on the backend (today only `api/dml/auth/*` exists);
what the backend must do for the cookie-based session is backend ticket **IAM/003**.
`/me/menu` (`packages/core/menu/useMenu.ts`) has no backend route yet either (IAM/002):
the workspace sidebar shows every page while the menu is unavailable (404/5xx/network)
and only the home/current page on 401/403 — hiding links is UX, the backend authorizes
every call. Do not "fix" either path from the FE side by guessing.

**Refresh-token rotation grace period (backend ticket IAM/001).** Refresh tokens are
single-use. In the browser, concurrent 401s share one refresh (the mutex in
`createBaseQueryWithReauth`, `packages/core/auth/authApi.ts`) and tabs/zones serialize on
a Web Lock in `refreshSession()`; the backend still has no verified grace period for
concurrent refreshes, which is the backstop where Web Locks are missing. Do not assume
this is fixed on the backend without checking IAM/001.

Also open and BE/Ops-owned: Shared/009 (Docker `IMAGE_TAG` uniqueness for rollback),
Shared/010 (confirm the backend SLA behind `serverFetch()`'s 8 s timeout), Shared/011
(`.github/CODEOWNERS` team handles are still placeholders — FE/org-admin-owned).

`zod` is pinned to v3 (`<4.6.6` has a known HIGH-severity DoS advisory,
[GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)) because
`@t3-oss/env-nextjs` (used by `packages/env-schema`, which every app's `env.ts` depends
on) pins a hard `peerDependency` on `"zod": "^3.0.0"` - bumping zod to the patched v4
line would break env validation repo-wide. `ci-frontend.yml`'s "Dependency vulnerability
scan" step (`pnpm audit --audit-level=high`) is `continue-on-error: true` because of
this one, currently-unfixable finding - don't assume a red/non-blocking result there
means nothing to look at; check if `@t3-oss/env-nextjs` has added zod v4 support yet,
and if so, upgrade and flip that step back to blocking.

## Architecture decisions

The Laravel backend (`archetype-intranet-new`) is a separate git repo, by explicit
decision; backend tickets (IAM/0xx, Shared/0xx) live in its `docs/tasks/`. This repo's
own `docs/adr/` holds architecture decisions specific to this codebase — e.g.
`0001-no-shared-bundle-across-zones.md` (why Module Federation / CDN-shared bundles are
rejected for now, and the threshold for revisiting that) and
`0002-ai-ready-engineering-system.md` (why `.claude/` has rules, skills and commands but
no agents).
