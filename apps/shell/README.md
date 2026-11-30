# shell

The "host" zone — serves `domain.com`, owns the top-level navigation/menu, and routes
requests for each business module to that module's own zone via Next.js's Proxy
convention (`apps/shell/proxy.ts`, hand-written — called "Middleware" prior to
Next.js 16, same mechanism; see the file's own doc comment for why this is Proxy and
not `next.config.ts`'s `rewrites()`), reading a routing table generated from
`modules.config.ts` by `scripts/generate-infra.ts` (see
`apps/shell/zone-routes.generated.js` — do not edit that file by hand).

This app intentionally has no business logic of its own — only `core/menu` (nav data)
and whatever cross-module chrome (header, sidebar) every module shares.

## Commands

```bash
pnpm --filter @archetype/shell run dev
pnpm --filter @archetype/shell run build
pnpm --filter @archetype/shell run test
```
