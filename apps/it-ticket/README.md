# it-ticket

The IT Ticket module - the first module migrated from the Laravel/Blade intranet and the
reference structure for later modules. See `packages/core/CLAUDE.md` for the
Open/Closed contract it relies on.

Routed as `zone: "internal"` in `modules.config.ts`: served under the shell's domain at
`/it-ticket/*`. Its `basePath` is `/it-ticket` (`base-path.generated.js`), so even when
run on its own it answers at `http://localhost:3101/it-ticket`, not `/`.

- `app/page.tsx` server-renders the first ticket list as the signed-in user
  (`serverFetch()` from `@archetype/core/server`, via the sealed session cookie), and
  `TicketList` takes over client-side with RTK Query.
- The workspace chrome (sidebar, tabs, quick search) is `@archetype/shared`'s
  `WorkspaceChrome`, wired in `app/providers.tsx`; its page list is
  `WORKSPACE_PAGES` in `@archetype/shared`.
- The module's reducers are `IT_TICKET_REDUCERS` (`modules/it-ticket/store/reducers.ts`) -
  the one object both the store and the typed hooks use.

## Running locally

Copy `.env.example` to `.env.local` and set the real `NEXT_PUBLIC_API_BASE_URL` (see the
root `CONTRIBUTING.md`). The dev server listens on port 3101 (`PORT` overrides); open it
through the shell (`http://localhost:3000/it-ticket`, sign-in included) or directly at
`http://localhost:3101/it-ticket`.

## Commands

```bash
pnpm --filter @archetype/it-ticket run dev
pnpm --filter @archetype/it-ticket run build
pnpm --filter @archetype/it-ticket run test       # Vitest - domain logic + components
pnpm --filter @archetype/it-ticket run e2e        # Playwright - sign-in redirect, list + a11y scan
pnpm --filter @archetype/it-ticket run type-check # next typegen && tsc --noEmit
pnpm --filter @archetype/it-ticket run lint
```

## Tests

- `modules/it-ticket/domain/ticketRules.test.ts` - SLA deadline, overdue, status
  transitions (pure logic).
- `modules/it-ticket/components/TicketList.test.tsx` - list, localized status filter and
  the `NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER` flag, with MSW mocking the network.
- `modules/it-ticket/store/ticketApi.test.tsx` - `getTickets`' Zod validation (a bad
  response surfaces as `isError`), through MSW.
- `e2e/ticket-list.spec.ts` - an anonymous visitor is sent to the sign-in page, and the
  module's critical read path plus an axe accessibility scan (backend mocked with
  `page.route()`). Not covered yet: ticket creation (no UI) and an end-to-end sign-in
  across zones (needs a real backend).

Running the E2E suite locally: install the browser once
(`pnpm --filter @archetype/it-ticket exec playwright install chromium`). Playwright
starts `next dev` on port 3101 (`PORT` overrides) or reuses a server already running
there, so that server's env applies: the suite expects sign-in to be required (no
`NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN=false` in `.env.development.local`) and needs a
`NEXT_PUBLIC_API_BASE_URL` (`.env.local`; CI uses the placeholder).
