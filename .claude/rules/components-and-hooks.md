---
description: Component and custom hook conventions
paths: ["**/components/**/*.tsx", "**/hooks/**/*.ts", "packages/shared/ui/**/*.tsx"]
---

# Components & Hooks rules

Full rationale: `docs/HANDBOOK.md` §2-3, `docs/HOWTO.md` §1-2.

## Components

1. `"use client"` on any business component using a hook (`useState`/`useSelector`/
   `useGetXQuery`...) — App Router defaults to Server Component. **Push the boundary
   as far down the tree as possible** — a parent doesn't need `"use client"` just
   because one of its children does; only the actual interactive leaf does. This is
   the single biggest performance lever Next.js App Router gives you (less client JS
   shipped, more of the tree stays server-rendered) — don't mark a whole page/layout
   `"use client"` to reach one stateful child deep inside it.
2. Early-return for loading/error BEFORE the main render path — no deep nested
   ternaries.
3. Prop names: `variant`, `size`, `disabled` for UI primitives (match
   `packages/shared/ui/atoms/button.tsx`) — don't invent synonyms (`type`, `kind`,
   `mode`) for the same concept.
4. A `packages/shared/ui/` component is `lowercase.tsx` (shadcn/ui file-naming
   convention, deliberate); a feature component in `modules/<name>/components/` or
   `app/components/` is `PascalCase.tsx`. Never mix the two naming conventions in one
   directory. `ui/` itself is organized into subfolders by category —
   `atoms/` (Box, Typography, Button, Badge, Link, Avatar, Divider, TextField — generic,
   composable primitives with no business/layout semantics), `layout/` (everything
   chrome-related, itself split into 2 further subfolders once it grew past ~5 files -
   `frame/` (the page skeleton/slots - AppFrame, AppSidebar, AppHeader, PageBody,
   PageHeader) and `sidebar/` (what actually fills that sidebar slot - ShellSidebar,
   ProductSwitcher, SidebarAccount, SidebarPinned, SidebarRecents, SidebarSearch) -
   with Breadcrumb, LanguageSwitcher, and TabStrip staying directly under `layout/`
   itself, each independent enough that forcing it into a 3rd bucket wouldn't earn its
   keep), `overlays/` (portal/floating UI — Menu, CommandPalette, NewTabDialog,
   NotificationsMenu, PanelSearchField, plus their shared non-component helpers
   `use-modal-dialog.ts`, `search-text.ts`, `list-navigation.ts`), `data-display/` (Table), `feedback/`
   (ErrorFallback), and `utils/` (cn, the polymorphic-ref helper, non-component
   constants — no React components). A new component goes in the subfolder matching
   what it IS, not where its first caller happens to live; a subfolder that grows past
   ~5-6 unrelated-ish files is itself a signal to look for a further split, the same
   reasoning that produced `layout/frame/` and `layout/sidebar/`. `layout/workspace/`
   holds the shared workspace chrome (`WorkspaceChrome`, the `WORKSPACE_PAGES` registry,
   its messages). The same signal applies to a single FILE: an oversized component is
   split into its own folder along its real seams, as
   `overlays/new-tab-dialog/{types.ts, search.ts, shared.tsx, desktop.tsx, mobile.tsx,
new-tab-dialog.tsx}` is (pure search logic, shared presentational pieces, desktop-only,
   mobile-only, and the stateful orchestrator keeping the original file name). The
   subfolders do NOT reintroduce per-subfolder barrel files — the root `packages/shared/index.ts` still re-exports
   every component directly from its own file (`./ui/atoms/box`,
   `./ui/layout/frame/app-frame`, `./ui/layout/sidebar/shell-sidebar`, ...), never
   through an intermediate `./ui/atoms/index.ts`, so tree-shaking is unaffected (see
   `packages/shared/index.ts`'s own comment on why a barrel-of-barrels was
   specifically avoided).
5. Loading/error states use `role="status"`/`role="alert"` (implicit ARIA live
   region) — don't add `aria-live` manually on top of this.
6. Only create a `packages/shared/ui/` component when ≥2 real places need the exact
   same markup (rule-of-2). A single consumer stays local to its module/app.
7. **Never `dangerouslySetInnerHTML` with unsanitized content** — 0 usage exists today,
   and ESLint blocks it (`no-unsafe-html.js`); if ever genuinely needed, sanitize with a
   real library (e.g. DOMPurify) at the point of render and give the reason in the
   `eslint-disable` comment. See `.claude/rules/api-and-security.md`
   for the full security rule set — this file only duplicates the one rule most
   likely to come up while writing a component.
8. **Every list render (`.map()`) needs a stable, unique `key`** — a real ID from the
   data (`ticket.id`, `item.path`), never the array index (breaks on
   reorder/insert/delete: React misattributes state/DOM to the wrong item).
9. **A component that's heavy and conditionally rendered** (a modal, a rich-text
   editor, a chart library, anything pulling in a large dependency only some users
   ever trigger) is a candidate for `next/dynamic` (with `ssr: false` if it's
   client-only) instead of bundling it into the initial page JS — apply it when such a
   component appears, not speculatively.
10. **A list rendering hundreds+ of rows** needs virtualization (e.g.
    `@tanstack/react-virtual`) — not needed at today's data sizes, but it is the
    threshold for when `TicketList`'s plain `.map()` needs to change.
11. **Prefer a `Record<DiscriminantType, X>` defined at module scope over an if/else-if
    chain or switch** when a branch is a clean lookup keyed by a single string union
    (which component to render, which handler to call, which label to show) — see
    `domain/ticketRules.ts`'s `SLA_HOURS_BY_PRIORITY`/`ALLOWED_TRANSITIONS`. The reason
    is readability + TypeScript exhaustiveness checking, **not speed** — a benchmark
    (Node 24/V8, see `docs/HANDBOOK.md` §2.1) found `if/else`/
    `switch` actually faster than object/Map lookup for this repo's typical 4-case
    enums; don't justify this pattern with a performance claim. Don't force it when a
    condition depends on multiple variables or each branch has genuinely distinct
    logic/side-effects — if/else or switch is still correct there.
12. **Never put `useMemo`/a custom hook around a `Record` lookup** — a static (prop/
    state-independent) `Record` belongs at module scope (created once, shared by every
    instance, cheaper and simpler than `useMemo`); one that must be rebuilt per render
    is cheap enough to just rebuild, with `useMemo` reserved for a profiled, proven
    need per general.md. The values stored in the `Record` must be stable references
    (components/functions declared at module scope) — a component defined inside the
    parent and put into the map is a brand new "type" to React on every render
    (triggers a full unmount/remount of that subtree) regardless of whether the map
    itself is memoized. ESLint's `react-hooks/static-components` catches the simple
    form of this (a component defined and rendered directly inside its parent) but
    does NOT catch this exact map-indirection
    shape — this one still needs code review, not just the lint rule.

13. **Internal file layout for a non-trivial `packages/shared/ui/` component** (see
    `tab-strip.tsx`, `product-switcher.tsx`, `sidebar-pinned.tsx`,
    `sidebar-recents.tsx`) — order the file in these sections, each under its own
    boxed comment header (a `// ----` line, `// Constants`, a `// ----` line), in this
    order: `Constants` (named
    `UPPER_SNAKE_CASE` numbers/strings instead of magic values, plus any
    `const X_STYLES = { ... } as const` object replacing repeated inline className
    strings), `Types`, `Helpers` (plain functions, e.g. `getTabTone()`), `Sub-components`
    (real components used as JSX tags, e.g. `<Tab/>`), `Component` (the exported one).
    `tab-strip.tsx` also has a `Hooks` section after `Helpers` and splits its
    sub-components into named groups:
    - A `renderX(args)` **helper that returns JSX, called as a plain function**
      (`{renderNavigationButton(frame, label)}`) — never instantiated as a JSX tag
      (`<RenderNavigationButton/>`) — carries no component "type" for React to diff, so
      it cannot trigger the remount-every-render bug `rerender-no-inline-components`
      warns about; that rule only fires for a function _used as_ `<Foo/>` and defined
      inside another component's body. A plain function call is exactly equivalent to
      writing that JSX inline.
    - The one real way to break this pattern: declaring a `renderX`/`getX` helper or a
      `*_STYLES` constant **inside** the exported component's own function body instead
      of at module scope — that recreates it on every render for no reason (same
      reasoning as rule 12 above). Keep every one of them at module scope, outside the
      exported component.
    - `cond && <JSX/>` inside one of these helpers (or directly in the component) still
      needs `cond` to be a real boolean (`Boolean(x)`, `x.length > 0`, a reference-type
      check) — never a raw possibly-`0`/possibly-`""` value - same as rule 2's ternary
      preference, just inside a helper now instead of inline.

14. **Never use `w-`/`h-`/`size-`/`max-w-`/`min-w-`/`max-h-`/`min-h-` with `xs`..`2xl`** (e.g. `max-w-lg`).
    `packages/tailwind-config/theme.css` defines spacing tokens `--spacing-xs`..`--spacing-2xl`
    (0.25-3rem), and Tailwind v4 resolves those size utilities from them instead of the
    usual container sizes - `max-w-lg` compiles to `max-width: 1.5rem`, silently
    collapsing the element. Use the numeric scale (`max-w-128` = 32rem) or an explicit
    value (`max-w-[32rem]`). ESLint enforces this (`no-spacing-size-class.js`).
    `gap-`/`p-`/`m-` with these names are fine - that IS the intended use of those tokens.

## Hooks

1. Write a custom hook only for a real, ≥2-place need, or logic complex enough to
   need isolated testing. This repo deleted speculative hooks before
   (`ticketSlice.statusFilter`-era pattern) — don't reintroduce it. A hand-built hook
   whose JSDoc says "0 consumer yet, remove if X by date Y" is an accepted interim
   state, not a pattern to copy without that note.
2. Hook name must exactly describe what it returns — no generic names (`useData`,
   `useLogic`).
3. A hook using a browser API (`window`, `document`, `localStorage`) must guard
   `typeof window !== "undefined"` (SSR runs it without a `window`).
4. A hook with a side effect (subscription, listener) must clean up in its `useEffect`
   return function.
5. A hook that calls an API is wrong — that's an RTK Query endpoint
   (`baseApi.injectEndpoints()`), auto-generates its own hook. Don't hand-write a hook
   that wraps `fetch()`.
