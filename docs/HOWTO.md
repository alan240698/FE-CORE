# HOWTO — the most common tasks

> This is a "how to" document, not a "why" one — see `docs/HANDBOOK.md` for the
> reasoning behind each rule. This file only lists the real steps, with short examples
> referencing real, verified files in this exact repo, for the tasks a new dev needs
> most often (see `engineering-standards-audit-2026-11-26.md` section I/L.7 — the gap
> "only learnable by example, no general HOWTO" is why this file exists).

## 1. Creating a new UI component

**When to put it in `packages/shared/ui/`:** only once **≥2 places** need the exact same
component (rule-of-2, see `docs/HANDBOOK.md` section 2). A component used in only 1
module belongs in `modules/<module>/components/` (or `app/components/` if it's used in
only 1 app and isn't a business module — see `apps/shell/app/components/Nav.tsx`).

**Steps** (real example: `packages/shared/ui/layout/frame/page-header.tsx`, created when
`apps/shell/app/page.tsx` and `apps/it-ticket/app/page.tsx` were found to have the exact
same duplicated markup):

1. File name `lowercase.tsx` if it's in `packages/shared/ui/` (shadcn/ui convention,
   deliberate), or `PascalCase.tsx` if it's in `modules/<module>/components/` or
   `app/components/` — never mix the two conventions in one directory. Inside
   `packages/shared/ui/`, pick the subfolder matching what the component IS -
   `atoms/`, `layout/`, `overlays/`, `data-display/`, or `feedback/` (see
   `packages/shared/README.md`'s own Structure section for what each one holds).
2. Export one function component + its own `interface <Name>Props` (don't inline the
   type in the parameter if it has more than 1-2 fields):

   ```tsx
   import { cn } from "../utils/cn";

   export interface PageHeaderProps {
     title: string;
     action?: React.ReactNode;
     className?: string;
   }

   export function PageHeader({ title, action, className }: PageHeaderProps) {
     return (
       <div className={cn("flex items-center justify-between", className)}>
         <h1 className="font-heading text-ag-teal-700 text-3xl font-semibold">{title}</h1>
         {action}
       </div>
     );
   }
   ```

3. Add the export to that package/module's `index.ts` (its ONE public surface — named
   export, never `export *`, see `docs/HANDBOOK.md` section 1).
4. If it's in `packages/shared/ui/`: add a matching `<name>.stories.tsx` in the SAME
   subfolder (see `packages/shared/ui/layout/frame/page-header.stories.tsx` as a template)
   — every shared UI component has a story alongside it.
5. Styling ONLY uses the tokens already defined in `packages/tailwind-config/theme.css`
   (`--color-ag-*`, `--font-*`) — never hardcode an arbitrary hex/px value (see
   `docs/HANDBOOK.md` section 10).

## 2. Writing a new custom hook

**When to write one:** only when the logic genuinely needs to reuse React state/effects
(not pure logic — pure logic doesn't need a hook, it belongs in `domain/` as a plain
function, see `docs/HANDBOOK.md` section 3). If the hook only reads a single field from
the Redux store across apps with different `RootState` shapes, the reference pattern is
`packages/core/auth/useAuth.ts` (note: this hook currently has no test of its own — if
you copy this pattern, add a test, don't repeat that gap):

```ts
import { useSelector } from "react-redux";
import type { AuthState } from "./authSlice";

/**
 * OPEN/CLOSED: works in EVERY app regardless of that app's actual RootState shape -
 * it only needs the state to have an "auth" field (always true, since StoreProvider
 * always wires authReducer under "auth").
 */
export function useAuth(): AuthState {
  return useSelector((state: { auth: AuthState }) => state.auth);
}
```

If the hook calls an API (rather than reading plain Redux state), that's an RTK Query
endpoint, not a hand-written custom hook — see "2. Adding your own API endpoint" in
`packages/core/CLAUDE.md`, use `baseApi.injectEndpoints()`, the hook (`useGetXxxQuery`)
is auto-generated, not hand-written.

File name `camelCase.ts`, starting with `use` (e.g. `useAuth.ts`, `useMenu.ts`).

### When your module adds its FIRST Redux slice: add `store/hooks.ts`

Don't hand-write `useSelector((state: { yourSlice: YourState }) => ...)` in every
component — easy to typo, goes out of sync when the slice changes. Add a
`modules/<module>/store/hooks.ts` file:

```ts
import { useDispatch, useSelector } from "react-redux";
import type { InferRootState, AppDispatch } from "@archetype/core";
import type { yourReducer } from "./yourSlice";

type YourExtra = { yourKey: typeof yourReducer };
export type RootState = InferRootState<YourExtra>;
export type { AppDispatch };

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

`YourExtra` must match the `extraReducers` you pass to `<StoreProvider>` in
`app/providers.tsx` EXACTLY — TypeScript cannot catch a mismatch between these 2 files
on its own (see the real example: `apps/it-ticket/modules/it-ticket/store/hooks.ts` +
`apps/it-ticket/app/providers.tsx`). From here on, use `useAppSelector`/`useAppDispatch`
instead of the bare `useSelector`/`useDispatch` in every component in the module.

## 3. Writing a new component test

Use Vitest + React Testing Library + MSW — **never mock the Redux store** (RTK Query
doesn't work with `redux-mock-store`, see the root `CLAUDE.md` rule 5). Real example:
`apps/it-ticket/modules/it-ticket/components/TicketList.test.tsx`.

**Steps:**

1. MSW handlers always live in their own `mocks/handlers.ts` file, **never** inline in
   the test file (even a simple test with just 1 handler) — see
   `apps/shell/app/mocks/handlers.ts`.
2. Use `renderWithProviders` from `@archetype/test-utils` (not RTL's bare `render`) — it
   already wraps a real Redux `Provider` with the `baseApi` middleware wired in.
3. Minimal test skeleton:

   ```tsx
   import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
   import { setupServer } from "msw/node";
   import { screen, waitFor } from "@testing-library/react";
   import { renderWithProviders } from "@archetype/test-utils";
   import { handlers } from "../mocks/handlers";
   import { YourComponent } from "./YourComponent";

   const server = setupServer(...handlers);
   beforeAll(() => server.listen());
   afterEach(() => server.resetHandlers());
   afterAll(() => server.close());

   describe("YourComponent", () => {
     it("renders data after loading from the API (via MSW)", async () => {
       renderWithProviders(<YourComponent />);
       await waitFor(() => {
         expect(screen.getByText("...")).toBeInTheDocument();
       });
     });
   });
   ```

4. Use `isError`/`isLoading` (RTK Query flags) to assert loading/error state, don't rely
   on the raw `error` object (see `docs/HANDBOOK.md` section 9).
5. RTL does NOT auto-cleanup between tests in this repo (`test.globals: true` isn't
   enabled) — `vitest.setup.ts` already has `afterEach(() => cleanup())` wired in for
   every app, no need to add it yourself.

## 4. Adding a Redux slice to a module (its first one)

> See `docs/HANDBOOK.md` section 7 for the REASONING behind each step — this file only
> lists the STEPS.

**When you need this:** your module has its own UI state (a filter, a selected tab, a
form draft...) — NOT server data (that always goes through RTK Query, see section 5
below).

1. Create the slice (`modules/<module>/store/<name>Slice.ts`), following
   `ticketSlice.ts`'s exact pattern:

   ```ts
   import { createSlice } from "@reduxjs/toolkit";
   import type { PayloadAction } from "@reduxjs/toolkit";

   export interface YourUiState {
     someFilter: "all" | "a" | "b";
   }

   const initialState: YourUiState = { someFilter: "all" };

   const yourSlice = createSlice({
     name: "your",
     initialState,
     reducers: {
       setSomeFilter(state, action: PayloadAction<YourUiState["someFilter"]>) {
         state.someFilter = action.payload;
       },
     },
   });

   export const { setSomeFilter } = yourSlice.actions;
   export const yourReducer = yourSlice.reducer;
   ```

   If this field's value set already exists as a Zod schema (e.g. an API contract enum)
   — derive it from that schema's `.options`, don't hand-type the value set again (see
   `docs/HANDBOOK.md` section 7.6).

2. Create `modules/<module>/store/hooks.ts` (see section 2 above — the
   `InferRootState`/`useAppSelector`/`useAppDispatch` pattern).

3. Wire it into `app/providers.tsx` (its own `"use client"`, NOT directly in
   `layout.tsx`):

   ```tsx
   import { StoreProvider } from "@archetype/core";
   import { yourReducer } from "../modules/<module>/store/yourSlice";
   export function Providers({ children }: { children: React.ReactNode }) {
     return <StoreProvider extraReducers={{ your: yourReducer }}>{children}</StoreProvider>;
   }
   ```

   `{ your: yourReducer }` must match `YourExtra` in `store/hooks.ts` EXACTLY —
   TypeScript cannot catch a mismatch between these 2 files on its own.

4. Use it in a component via `useAppSelector`/`useAppDispatch` from `store/hooks.ts` —
   NOT the bare `useSelector`/`useDispatch`.

## 5. Adding a new API endpoint (RTK Query)

**When you need this:** your module needs to call a new resource on the Laravel
backend.

1. In `modules/<module>/store/<name>Api.ts`, `injectEndpoints()` into the shared
   `baseApi` — do NOT create your own `createApi()`:

   ```ts
   import { z } from "zod";
   import { baseApi, parseApiResponse } from "@archetype/core";
   import { YourSchema } from "../types/your";
   import type { Your } from "../types/your";

   export const YOUR_PATH = "/your-resource";

   const yourApi = baseApi.injectEndpoints({
     endpoints: (builder) => ({
       getYour: builder.query<Your[], void>({
         query: () => YOUR_PATH,
         transformResponse: (raw) => parseApiResponse(z.array(YourSchema), raw, "getYour"),
       }),
     }),
   });

   export const { useGetYourQuery } = yourApi;
   ```

2. Response type/schema: Zod is the SSOT (`z.infer`), don't hand-write a separate type
   (see `docs/HANDBOOK.md` section 4.4).
3. `transformResponse` ALWAYS goes through `parseApiResponse()` (never a bare
   `.parse()`/`as T`) — it logs the real reason before rejecting bad data.
4. The component uses the auto-generated `useGetYourQuery()` — read
   `isLoading`/`isError`/`data`, don't call `fetch()` yourself.

---

Missing a HOWTO for something else you run into often? Add a new section to this file
with a real example — don't write a theoretical sample that hasn't actually been run
through `pnpm run test`/`pnpm run build`.
