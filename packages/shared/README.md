# `@archetype/shared`

Shared UI primitives (`ui/`) + pure-React hooks (`hooks/`) used by every app. Public
surface is `index.ts` only — named exports, never `export *` (see `docs/HANDBOOK.md` §1).

## Why this package is deliberately Next.js-free

Unlike `packages/core`, this package must **never** import Next.js or Redux —
`packages/shared/ui`'s Storybook build runs in isolation and must never need the rest
of the stack to render a component in the story viewer. If a component genuinely needs
Next.js/Redux, it belongs in `packages/core` or a module's own
`modules/<name>/components/`, not here. See `.claude/rules/architecture.md` rule 4.

## Structure

```
ui/        - UI primitives (lowercase.tsx file names - shadcn/ui convention, deliberate)
  <name>.tsx
  <name>.stories.tsx   - every ui/ component has a matching story
  .storybook/          - Storybook config, isolated from the rest of the monorepo
hooks/      - pure-React hooks with 0 Next.js/Redux dependency
```

## When to add something here (rule-of-2)

Only when **≥2 real places** (2 apps, or 2 modules) need the exact same component/hook
— a single consumer stays local to its own module/app. Every hook in `hooks/` today has
a `STATUS` doc-comment noting it currently has 0 real consumer and the trigger
condition for removing it if that stays true — this is an intentional, tracked
exception (see `audit-architecture-security-review-2026-11-27.md`, repo
`archetype-intranet-new`), not a pattern to copy without that note.

## Commands

```bash
pnpm --filter @archetype/shared run test            # Vitest (hooks + component tests)
pnpm --filter @archetype/shared run storybook        # dev server, localhost:6006
pnpm --filter @archetype/shared run build:storybook  # static build, storybook-static/
pnpm --filter @archetype/shared run lint
pnpm --filter @archetype/shared run type-check
```

## Test coverage status

- `ui/`: `Button`, `Table`, `PageHeader`, `ErrorFallback` — each has a Storybook story
  (visual/interaction coverage), not all have a Vitest unit test (most are thin enough
  that the story + consuming app's own tests cover them).
- `hooks/`: `useDebounce`, `useThrottle` have real red/green-verified Vitest tests
  (including fake-timer edge cases). `useControllableState`, `useBreakpoint` have
  basic tests. None have a real app consumer yet (see rule-of-2 note above).

## Full conventions

`docs/HANDBOOK.md` §2 (components), §3 (hooks), §10 (styling) for the "why" behind
every rule above, with ✅/❌ examples. `.claude/rules/components-and-hooks.md` for the
terse, enforceable version.
