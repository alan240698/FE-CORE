# HOWTO — the most common tasks

> This is a "how to" document, not a "why" one — see `docs/HANDBOOK.md` for the
> reasoning behind each rule. This file only lists the real steps, with short examples
> referencing real files in this repo, for the tasks a new dev needs most often.

## 1. Creating a new UI component

**When to put it in `packages/shared/ui/`:** only once **≥2 places** need the exact same
component (rule-of-2, see `docs/HANDBOOK.md` section 2). A component used in only 1
module belongs in `modules/<module>/components/` (or `app/components/` if it's used in
only 1 app and isn't a business module — see `apps/shell/app/components/Nav.tsx`).

**Steps** (real example: `packages/shared/ui/layout/frame/page-header.tsx`, extracted
because `apps/shell/app/(workspace)/page.tsx` and `apps/it-ticket/app/page.tsx` had the
exact same markup):

1. File name `lowercase.tsx` if it's in `packages/shared/ui/` (shadcn/ui convention,
   deliberate), or `PascalCase.tsx` if it's in `modules/<module>/components/` or
   `app/components/` — never mix the two conventions in one directory. Inside
   `packages/shared/ui/`, pick the subfolder matching what the component IS -
   `atoms/`, `layout/`, `overlays/`, `data-display/`, or `feedback/` (see
   `packages/shared/README.md`'s own Structure section for what each one holds).
2. Export one function component + its own `interface <Name>Props` (don't inline the
   type in the parameter if it has more than 1-2 fields):

   ```tsx
   import type React from "react";
   import { cn } from "../../utils/cn";

   export interface PageHeaderProps {
     title: string;
     action?: React.ReactNode;
     className?: string;
   }

   export function PageHeader({ title, action, className }: PageHeaderProps) {
     return (
       <div
         className={cn(
           "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
           className,
         )}
       >
         <h1 className="font-display text-neutral-900 text-3xl font-semibold">{title}</h1>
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
   (`--color-*`, `--font-*`, the spacing/radius/shadow scales) — never hardcode an
   arbitrary hex/px value (see `docs/HANDBOOK.md` section 10).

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

/** Works in any app: only needs `state.auth`, which core's StoreProvider always wires. */
export function useAuth(): AuthState {
  return useSelector((state: { auth: AuthState }) => state.auth);
}
```

If the hook calls an API (rather than reading plain Redux state), that's an RTK Query
endpoint, not a hand-written custom hook — see "2. Adding an API endpoint of your own
for your module" in `packages/core/CLAUDE.md`, use `baseApi.injectEndpoints()`, the hook (`useGetXxxQuery`)
is auto-generated, not hand-written.

File name `camelCase.ts`, starting with `use` (e.g. `useAuth.ts`, `useMenu.ts`).

### When your module adds its FIRST Redux slice: add `store/hooks.ts`

Don't hand-write `useSelector((state: { yourSlice: YourState }) => ...)` in every
component — easy to typo, goes out of sync when the slice changes. Put the module's
reducers in ONE object (`modules/<module>/store/reducers.ts`, exported from the
module's `index.ts`):

```ts
import { yourReducer } from "./yourSlice";

export const YOUR_MODULE_REDUCERS = { your: yourReducer };
```

and type the hooks from that same object in `modules/<module>/store/hooks.ts`:

```ts
import { useDispatch, useSelector } from "react-redux";
import type { InferRootState, AppDispatch } from "@archetype/core";
import type { YOUR_MODULE_REDUCERS } from "./reducers";

export type RootState = InferRootState<typeof YOUR_MODULE_REDUCERS>;
export type { AppDispatch };

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

`app/providers.tsx` passes the same object to `<StoreProvider extraReducers>`, so the
store and its types can't drift (real example: `apps/it-ticket/modules/it-ticket/store/
{reducers,hooks}.ts` + `apps/it-ticket/app/providers.tsx`). From here on, use `useAppSelector`/`useAppDispatch`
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

2. Create `modules/<module>/store/reducers.ts` + `store/hooks.ts` (see section 2 above
   — the `<MODULE>_REDUCERS`/`InferRootState`/`useAppSelector`/`useAppDispatch`
   pattern).

3. Wire it into `app/providers.tsx` (its own `"use client"`, NOT directly in
   `layout.tsx`):

   ```tsx
   import { StoreProvider } from "@archetype/core";
   import { YOUR_MODULE_REDUCERS } from "@/modules/<module>";
   export function Providers({ children }: { children: React.ReactNode }) {
     return <StoreProvider extraReducers={YOUR_MODULE_REDUCERS}>{children}</StoreProvider>;
   }
   ```

   Pass the same `<MODULE>_REDUCERS` object `store/hooks.ts` is typed from — never an
   inline `{ ... }` literal, which TypeScript can't check against the hooks' types.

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

## 6. Adding a new business module (app)

Never hand-create `apps/<name>/`. Local setup (Node 24, `.env.local` per app) is in
`CONTRIBUTING.md`'s Setup section.

1. `pnpm run create-module <name>` (an internal module, served at `/<name>` under the
   shell's domain) or `pnpm run create-module <name> --zone standalone --domain <domain>`.
   The name is validated first (`config/schemas.ts`: kebab-case, not `shell`/`api`/
   `auth`/`login` or another shell route, not a duplicate).
2. Review the `modules.config.ts` and `packages/shared/ui/layout/workspace/` diffs - give
   the new page a real icon, description and Vietnamese label.
3. `pnpm install`, then `pnpm run generate-infra` (`.env.example`, `Dockerfile`,
   `base-path.generated.js`, `infra/swarm/<name>.yml`, the shell's zone route).
4. `cp apps/<name>/.env.example apps/<name>/.env.local`, set the real
   `NEXT_PUBLIC_API_BASE_URL`, then `pnpm --filter @archetype/<name> run build`.
5. Fill `modules/<name>/{domain,store,components,types,mocks,messages}/` (sections 1-5
   above), add an `e2e/*.spec.ts` for the critical path (CI runs it automatically) and
   the team's line in `.github/CODEOWNERS`.

Dev ports are assigned in `modules.config.ts` order: internal modules from 3101,
standalone ones from 4101 (`scripts/generate-infra/module-info.ts`).

## 7. Adding an environment variable or a feature flag

Values are never hardcoded per app: they live in the root config files and are
generated into every app's `.env.example`, `Dockerfile` (build args) and Swarm stack.

- **Public, build-time** (`NEXT_PUBLIC_*`): add it to `SharedEnvironmentSchema` in
  `environments.config.ts` with a schema from `config/schemas.ts` (not a bare
  `z.string()`) and its committed default. If that default can only be a placeholder,
  add the name to `DEPLOYMENT_BUILD_ARGS` (the Dockerfile then refuses to build without
  `--build-arg`). Read it Zod-validated where it is used - an app's `env.ts`
  (`createArchetypeEnv()`) or a small parser like `apiBaseUrl.ts`/`featureFlags.ts` -
  with `process.env.NEXT_PUBLIC_X` written out literally (Next.js inlines only literal
  reads) and no `?? "literal"` fallback (import the default from the config instead).
- **Server-only, runtime**: `ServerEnvironmentSchema` in the same file; the stacks get
  `${NAME:-default}`, so a deployment changes it without a rebuild.
- **Secret**: `ServerSecretsSchema`, committed empty. Only `AUTH_COOKIE_SECRET` is wired
  to a Docker secret today (`AUTH_COOKIE_SECRET_FILE` in
  `scripts/generate-infra/templates/swarm-stack.ts`) - a new secret needs the same wiring.
- **Feature flag**: `feature-flags.config.ts` (`NEXT_PUBLIC_FEATURE_*`, `"true"`/
  `"false"`), only together with its first reader and a test of both states (see
  `apps/it-ticket/modules/it-ticket/featureFlags.ts`).

Then `pnpm run generate-infra`, commit the generated files (`pnpm run
generate-infra:check` in CI catches a forgotten run) and update your own `.env.local`.

---

Missing a HOWTO for something else you run into often? Add a new section to this file
with a real example — don't write a theoretical sample that hasn't actually been run
through `pnpm run test`/`pnpm run build`.
