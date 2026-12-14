# shell

The host zone: serves the domain root, the sign-in pages (`app/(auth)`: `/login` and
`/auth/sso/callback`), the session route (`app/api/session/[action]`), the health route
(`app/api/health`), and routes `/<module>/*` of every internal module to that module's
own zone through Next.js Proxy (`proxy.ts`, reading `zone-routes.generated.js`,
generated from `modules.config.ts` - see `proxy.ts` for why it isn't `rewrites()`).
Standalone modules are never proxied (they have their own origin).

Signed-in pages (`app/(workspace)`) render inside `@archetype/shared`'s
`WorkspaceChrome`. No business logic lives here.

## Running locally

Copy `.env.example` to `.env.local` and set the real `NEXT_PUBLIC_API_BASE_URL` (see the
root `CONTRIBUTING.md`). The dev server listens on `http://localhost:3000` (`PORT`
overrides). `/it-ticket/*` is forwarded to `ZONE_URL_IT_TICKET`, which in dev falls
back to `http://localhost:3101` - run the it-ticket dev server too (`pnpm run dev` from
the root starts both). In production an unset or invalid `ZONE_URL_<MODULE>` makes the
shell answer 503 for that module.

## Commands

```bash
pnpm --filter @archetype/shell run dev
pnpm --filter @archetype/shell run build
pnpm --filter @archetype/shell run test
pnpm --filter @archetype/shell run type-check   # next typegen && tsc --noEmit
pnpm --filter @archetype/shell run lint
```

## Tests

- `app/(auth)/components/LoginView.test.tsx`, `SsoCallbackView.test.tsx` - the sign-in
  forms and the SSO callback.
- `app/components/Nav.test.tsx`, `UserStatus.test.tsx`.
- `zone-routes.test.ts` - the generated zone routes (internal modules only, `zoneOrigin()`
  validation and its local-dev fallback).
- No E2E suite yet; the session route handler is tested in `packages/core`.
