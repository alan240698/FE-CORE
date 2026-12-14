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
ui/        - UI primitives (lowercase.tsx file names - shadcn/ui convention, deliberate),
             organized into subfolders by category:
  atoms/         - generic, composable primitives (Box, Typography, Button, Badge,
                   Link, Avatar, Divider, TextField) - no business/layout semantics
  layout/        - everything chrome-related:
    frame/           - the page skeleton/slots (AppFrame, AppSidebar, AppHeader,
                       PageBody, PageHeader)
    sidebar/         - what fills that sidebar slot (ShellSidebar, ProductSwitcher,
                       SidebarAccount, SidebarPinned, SidebarRecents, SidebarSearch)
    workspace/       - WorkspaceChrome (the signed-in chrome every app mounts),
                       WORKSPACE_PAGES/WORKSPACE_ZONES (pages.ts) and its messages -
                       scripts/create-module.ts inserts a new module's zone and page here
    Breadcrumb, LanguageSwitcher, TabStrip - directly under layout/
  overlays/      - portal/floating UI (Menu/MenuItem, CommandPalette, NewTabDialog,
                   NotificationsMenu, PanelSearchField) plus their internal helpers
                   (use-modal-dialog, list-navigation, search-text)
  data-display/  - Table
  feedback/      - ErrorFallback
  utils/         - cn (tailwind-merge with the theme's custom names), the
                   polymorphic-ref helper, control sizes, surface classes - no React
                   components here
  <subfolder>/<name>.tsx
  <subfolder>/<name>.stories.tsx   - stories live next to the component
  .storybook/    - Storybook config (stories glob is recursive), isolated from the
                   rest of the monorepo
hooks/      - pure-React hooks with 0 Next.js/Redux dependency
```

The root `index.ts` still re-exports every component directly from its own file
(never through a per-subfolder `index.ts`) - this subfolder split does NOT add a
barrel-of-barrels; see `index.ts`'s own comment.

A few component contracts worth knowing before using them:

- `Button` with `iconOnly` must get an `aria-label` (or `aria-labelledby`) - the props
  type requires it.
- `Menu` takes an `id` for the trigger's `aria-controls`; `MenuItem`'s optional `checked`
  makes it one choice of a set (`menuitemradio` with `aria-checked`).
- Spacing tokens (`xs`..`2xl`) are for `gap-`/`p-`/`m-` only; ESLint
  (`no-spacing-size-class`) rejects them in `w-`/`h-`/`size-`/`min-`/`max-` classes.

## When to add something here (rule-of-2)

Only when **≥2 real places** (2 apps, or 2 modules) need the exact same component/hook
— a single consumer stays local to its own module/app.

Hooks with a real consumer today: `useWorkspaceTabs` (+ `clearWorkspaceTabs`, called on
sign-out; tabs are stored per user) and `useCache` (`WorkspaceChrome`), `useStoredFlag`
(`ShellSidebar`), `useMediaQuery` (`AppFrame`, `NewTabDialog`), `useFocusTrap`
(`AppFrame`, the overlays' modal helper). The rest are exported ahead of a consumer as a
tracked interim exception: each carries a "No consumer yet (rule-of-2 interim): remove if
still unused by 2027-02-28" note. `validateFile` (with `useFileUpload`) returns an error
code - `FileValidationError.code` is `too-large` / `extension-not-allowed` /
`type-not-allowed` - for the caller to translate. Don't copy this pattern without that
note.

## Commands

```bash
pnpm --filter @archetype/shared run test            # Vitest (hooks + component tests)
pnpm --filter @archetype/shared run storybook        # dev server, localhost:6006
pnpm --filter @archetype/shared run build:storybook  # static build, storybook-static/
pnpm --filter @archetype/shared run lint
pnpm --filter @archetype/shared run type-check
```

## Test coverage status

- `ui/`: every component except `LanguageSwitcher` and `WorkspaceChrome` has a Storybook
  story. Vitest tests cover the atoms with behavior (Avatar, Button, Divider, Link,
  TextField), `ErrorFallback`, `Breadcrumb`, `LanguageSwitcher`, `TabStrip`, `AppFrame`,
  the sidebar parts (except `SidebarSearch`), `WorkspaceChrome`, the overlays (except
  `PanelSearchField`) and `cn`.
- `hooks/`: every hook has a Vitest suite except `useUploadTask` (internal, covered
  through `useFileUpload`/`useChunkUpload`).

## Full conventions

`docs/HANDBOOK.md` §2 (components), §3 (hooks), §10 (styling) for the "why" behind
every rule above, with ✅/❌ examples. `.claude/rules/components-and-hooks.md` for the
terse, enforceable version.
