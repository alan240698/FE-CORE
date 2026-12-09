# shell

The host zone: serves the domain root, the sign-in pages (`app/(auth)`), the session
route (`app/api/session/[action]`), and routes `/<module>/*` to each module's own zone
through Next.js Proxy (`proxy.ts`, reading `zone-routes.generated.js`, generated from
`modules.config.ts` - see `proxy.ts` for why it isn't `rewrites()`).

Signed-in pages (`app/(workspace)`) render inside `@archetype/shared`'s
`WorkspaceChrome`. No business logic lives here.

## Commands

```bash
pnpm --filter @archetype/shell run dev
pnpm --filter @archetype/shell run build
pnpm --filter @archetype/shell run test
```
