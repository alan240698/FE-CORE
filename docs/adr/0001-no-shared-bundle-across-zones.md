# ADR 0001 — Do not implement a shared JS bundle mechanism across Multi-Zones apps

**Date:** 2026-11-26
**Status:** Accepted — revisit when a threshold in "When to revisit" below is met.

## Context

Each business module (`shell`, `it-ticket`, and future modules) is its own independent
Next.js app, deployed separately (Next.js Multi-Zones, path-based routing via `basePath`

- rewrite - see `scripts/generate-infra.ts`). A comprehensive architecture audit
  (`audit-nextjs-core-principal-architect-2026-11-26.md`, repo `archetype-intranet-new`,
  finding PERF-3) confirmed for real: each app bundles its own copy of
  React/Redux Toolkit/RTK Query - ~100-230KB of vendor JS duplicated across zones, not
  shareable via the browser cache (different origin/path, different hash).

## Considered

1. **Module Federation** (a Webpack plugin) — **not feasible** with the Turbopack this
   repo uses (every `next.config.ts` has `turbopack: { rules: {...} }` for CSS).
   Turbopack cannot run a Webpack plugin or accept a custom `webpack()` config. Using
   Module Federation would mean dropping Turbopack entirely, going back to Webpack for
   EVERY app - losing the dev/build speed the project chose Turbopack for in the first
   place. `next-rspack` (a potential replacement) is still experimental, with no
   official confirmation it supports Module Federation for a micro-frontend pattern
   (see the discussion at
   [vercel/next.js#77800](https://github.com/vercel/next.js/discussions/77800), still
   unanswered).

2. **CDN-shared vendor bundle (externals)** — the "externals" mechanism (marking
   React/Redux as global, loaded via a shared CDN `<script>`) is a Webpack mechanism
   (`resolve.externals`) with **no clean path under Turbopack**. Turbopack's
   `next.config.js` only has `resolveAlias` (equivalent to `resolve.alias`, NOT
   `externals`), and the official docs confirm the old `esmExternals` isn't supported
   either. It could be "hacked" via `resolveAlias` pointing to a shim that reads
   `window.React`, but React 19 has multiple entry points (`react/jsx-runtime`,
   `scheduler`...) that would each need their own shim - fragile, likely to break on a
   React upgrade, not reliable enough for production. Additional risk: it would require
   loosening the existing CSP's `script-src` (`'self' 'unsafe-inline'`, see
   `packages/next-config/index.js`) to allow the CDN domain, plus a version mismatch
   risk between apps if their React versions ever drifted.

3. **Merge into a single Next.js app** (drop Multi-Zones, use route groups instead of
   separate zones) — eliminates the duplication entirely, but breaks the exact reason
   Multi-Zones was chosen in the first place: **independent deploy/rollback per
   module** (verified for real via `infra/swarm/*.yml` - each module has its own Swarm
   stack and its own healthcheck).

4. **Turborepo remote caching** — a completely different problem, not to be confused
   with this one: remote caching speeds up build/CI (reusing a previous `turbo run
build` result), it has NO effect on the size of the JS bundle the end user's browser
   actually has to download.

## Decision

**Implement nothing for now.** At the current scale (2 apps, 1 real business module,
~100-230KB of duplication per module), the cost of both technically-feasible options
(Module Federation, CDN externals) outweighs the real benefit - consistent with the
"avoid premature optimization" discipline this project has applied throughout (a prior
audit confirmed: 0 unevidenced `useMemo`/`useCallback` anywhere, noted as a strength,
not a gap).

## When to revisit this decision

- When there are **≥4-5 real modules** (the total duplicated vendor JS adds up enough
  to be worth reconsidering - today's 2 apps × ~100-230KB isn't a real problem yet).
- When `next-rspack` + Module Federation moves out of the experimental stage with
  official confirmation it supports the micro-frontend pattern.
- When there's real data (Real User Monitoring / Lighthouse CI) showing the duplicated
  bundle size is actually affecting users' Core Web Vitals - this should not be
  optimized based on theoretical estimates.

## Related

- `audit-nextjs-core-principal-architect-2026-11-26.md` (repo `archetype-intranet-new`),
  finding PERF-3 and roadmap item P3-2.
- `scripts/generate-infra.ts`, `infra/swarm/*.yml` - the technical reasons
  Multi-Zones/independent-Swarm-stacks were chosen from the start, still valid, and the
  main constraint that rules out option 3 (merging into one app).
