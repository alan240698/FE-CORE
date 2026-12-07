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
   `atoms/` (Box, Typography, Button, Badge, Link, Avatar, Divider — generic,
   composable primitives with no business/layout semantics), `layout/` (everything
   chrome-related, itself split into 2 further subfolders once it grew past ~5 files -
   `frame/` (the page skeleton/slots - AppFrame, AppSidebar, AppHeader, PageBody,
   PageHeader) and `sidebar/` (what actually fills that sidebar slot - ShellSidebar,
   ProductSwitcher, SidebarAccount, SidebarPinned, SidebarRecents, SidebarSearch) -
   with Breadcrumb, LanguageSwitcher, and TabStrip staying directly under `layout/`
   itself, each independent enough that forcing it into a 3rd bucket wouldn't earn its
   keep), `overlays/` (portal/floating UI — Menu, CommandPalette, NewTabDialog,
   NotificationsMenu, PanelSearchField), `data-display/` (Table), `feedback/`
   (ErrorFallback), and `utils/` (cn, the polymorphic-ref helper, non-component
   constants — no React components). A new component goes in the subfolder matching
   what it IS, not where its first caller happens to live; a subfolder that grows past
   ~5-6 unrelated-ish files is itself a signal to look for a further split, the same
   reasoning that produced `layout/frame/` and `layout/sidebar/` (2026-12-03). The same
   signal applies to a single FILE, not just a folder: `overlays/new-tab-dialog.tsx`
   grew to 1400 lines (3x the next-largest file in `ui/`) and was split
   (2026-12-07) into `overlays/new-tab-dialog/{types.ts, search.ts, shared.tsx,
desktop.tsx, mobile.tsx, new-tab-dialog.tsx}` along its real seams (pure
   search/ranking logic, presentational pieces shared by both layouts, desktop-only,
   mobile-only, and the stateful orchestrator) — `new-tab-dialog.tsx` keeps that name
   inside its own new folder specifically so `packages/shared/index.ts`'s import path
   only grows a `/new-tab-dialog` suffix, not a rename. This
   subfolder split (2026-12-01, deepened 2026-12-03 and 2026-12-07) does NOT reintroduce
   per-subfolder barrel files — the root `packages/shared/index.ts` still re-exports
   every component directly from its own file (`./ui/atoms/box`,
   `./ui/layout/frame/app-frame`, `./ui/layout/sidebar/shell-sidebar`, ...), never
   through an intermediate `./ui/atoms/index.ts`, so tree-shaking is unaffected (see
   `packages/shared/index.ts`'s own comment on why a barrel-of-barrels was
   specifically avoided).
5. Loading/error states use `role="status"`/`role="alert"` (implicit ARIA live
   region) — don't add `aria-live` manually on top of this.
6. Only create a `packages/shared/ui/` component when ≥2 real places need the exact
   same markup (rule-of-2). A single consumer stays local to its module/app.
7. **Never `dangerouslySetInnerHTML` with unsanitized content** — 0 usage exists today;
   if ever genuinely needed, sanitize with a real library (e.g. DOMPurify) at the
   point of render and say so in a comment. See `.claude/rules/api-and-security.md`
   for the full security rule set — this file only duplicates the one rule most
   likely to come up while writing a component.
8. **Every list render (`.map()`) needs a stable, unique `key`** — a real ID from the
   data (`ticket.id`, `item.path`), never the array index (breaks on
   reorder/insert/delete: React misattributes state/DOM to the wrong item). Every
   `.map()` in this repo today already does this correctly (`key={item.path}`,
   `key={status}`, `key={ticket.id}`) — keep it that way for every new one.
9. **A component that's heavy and conditionally rendered** (a modal, a rich-text
   editor, a chart library, anything pulling in a large dependency only some users
   ever trigger) is a candidate for `next/dynamic` (with `ssr: false` if it's
   client-only) instead of bundling it into the initial page JS. 0 such component
   exists today (2 small apps, no heavy conditional UI) — this is the trigger
   condition to apply the pattern when one appears, not something to add
   speculatively now.
10. **A list rendering hundreds+ of rows** needs virtualization (e.g.
    `@tanstack/react-virtual`) — not needed today (max a handful of mock tickets), but
    is the concrete threshold for when `TicketList`'s plain `.map()` needs to change,
    per `audit-ui-ux-a11y-2026-11-27.md`.
11. **Prefer a `Record<DiscriminantType, X>` defined at module scope over an if/else-if
    chain or switch** when a branch is a clean lookup keyed by a single string union
    (which component to render, which handler to call, which label to show) — see
    `domain/ticketRules.ts`'s `SLA_HOURS_BY_PRIORITY`/`ALLOWED_TRANSITIONS`. The reason
    is readability + TypeScript exhaustiveness checking, **not speed** — a real
    benchmark (Node 24/V8, 2026-11-30, see `docs/HANDBOOK.md` §2.1) found `if/else`/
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
    form of this (a component defined and rendered directly inside its parent) but,
    verified by testing it directly, does NOT reliably catch this exact map-indirection
    shape — this one still needs code review, not just the lint rule.

13. **Internal file layout for a non-trivial `packages/shared/ui/` component**
    (established 2026-12-03, applied first to `tab-strip.tsx`/`product-switcher.tsx`/
    `sidebar-pinned.tsx`/`sidebar-recents.tsx` and meant to keep spreading to the rest
    of `ui/` over time) — order the file in these sections, each under its own
    `// --- Section ---` comment divider, in this order: `Constants` (named
    `UPPER_SNAKE_CASE` numbers/strings instead of magic values, plus any
    `const X_STYLES = { ... } as const` object replacing repeated inline className
    strings), `Types`, `Helpers` (plain functions, e.g. `getTabTone()`), `Sub-components`
    (real components used as JSX tags, e.g. `<Tab/>`), `Component` (the exported one).
    Verified with the `vercel-react-best-practices` skill before endorsing this as a
    pattern to keep using, not just by eye:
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

14. **Never use `max-w-`/`w-`/`h-`/`size-` with `xs`, `sm` or `md`** (e.g. `max-w-sm`).
    `packages/tailwind-config/theme.css` defines custom spacing tokens `--spacing-xs/sm/md`
    (0.25/0.5/1rem), and Tailwind v4 resolves those size utilities from them instead of
    the usual container sizes - `max-w-sm` compiles to `max-width: 0.5rem`, silently
    collapsing the element (verified in the built CSS, 2026-12-07; it had broken
    NewTabDialog's empty-state popup unnoticed). Use the numeric scale (`max-w-96` =
    24rem) or an explicit value (`max-w-[24rem]`). `gap-`/`p-`/`m-` with these names are
    fine - that IS the intended use of those tokens.

## Hooks

1. Write a custom hook only for a real, ≥2-place need, or logic complex enough to
   need isolated testing. This repo deleted speculative hooks before
   (`ticketSlice.statusFilter`-era pattern) — don't reintroduce it. A hand-built hook
   whose JSDoc says "0 consumer yet, remove if X by date Y" is an accepted interim
   state (see `packages/shared/hooks/*`), not a pattern to copy without that note.
2. Hook name must exactly describe what it returns — no generic names (`useData`,
   `useLogic`).
3. A hook using a browser API (`window`, `document`, `localStorage`) must guard
   `typeof window !== "undefined"` — relevant the day the first such hook is written
   (none exist yet).
4. A hook with a side effect (subscription, listener) must clean up in its `useEffect`
   return function.
5. A hook that calls an API is wrong — that's an RTK Query endpoint
   (`baseApi.injectEndpoints()`), auto-generates its own hook. Don't hand-write a hook
   that wraps `fetch()`.
