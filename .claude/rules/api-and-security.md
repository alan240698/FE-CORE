---
description: API integration, authentication, and security-sensitive rules
paths: ["**/api-client/**/*.ts", "**/auth/**/*.ts", "**/store/*Api.ts", "**/*.config.ts"]
---

# API & Security rules

Full rationale: `docs/HANDBOOK.md` §6, §9, §10; `packages/core/CLAUDE.md`.

1. **Every call to the Laravel backend goes through `baseApi.injectEndpoints()`**
   (client) or `@archetype/core/server`'s `serverFetch()` (Server Component). Never a
   raw `fetch()` in a component or `useEffect`.
2. **`serverFetch(path, { schema, fallback, auth })`** — `schema` and `fallback` are
   required. `auth: "user"` (default) calls the API as the signed-in user via the sealed
   access-token cookie; `auth: "anonymous"` is for public data. Its result is a
   placeholder for the client-side RTK Query hook that mounts right after, never the
   sole source of truth. It never throws; on any failure it returns `fallback`.
   Modules never read or pass a token themselves.
3. **`baseUrl` always through `apiBaseUrl` / `environments.config.ts`** — never read
   `process.env.NEXT_PUBLIC_API_BASE_URL` directly anywhere else. A missing/invalid
   value must fail the build immediately (Zod), not silently fall back.
4. **Auth header/refresh always through `baseQueryWithReauth`/`AuthStrategy`** — no
   module refreshes a token itself; the ONLY refresh entry point is `refreshSession()`
   (`packages/core/auth/sessionClient.ts`), which calls the shell's same-origin
   `POST /api/session/refresh` (never Laravel directly). It shares one in-flight request
   per tab and holds a cross-tab/cross-zone Web Lock; `createBaseQueryWithReauth`
   (`authApi.ts`) adds a mutex for concurrent 401s. Together they stop N requests/tabs
   from sending the single-use refresh token N times; reimplementing them risks
   reintroducing that race.
5. **Never guess-fix a backend route mismatch from the frontend.** If an endpoint the
   FE calls doesn't match what the backend actually serves (verified via
   `php artisan route:list`, not assumption), file a ticket for the backend to confirm
   intent — don't silently change the FE path to "whatever seems to work."
6. **Never treat a frontend-only check as real authorization.** Menu/route hiding is a
   UI convenience; actual permission enforcement must happen server-side. If a feature
   needs real access control and the backend hasn't confirmed server-side enforcement,
   that's a blocker to flag, not something the FE can compensate for.
7. **Token storage (RFC 10017 §6.2 "Token-Mediating Backend" + the BFF pattern for
   Server Components)**:
   - the ACCESS token lives in Redux memory for the browser, and a SEALED copy
     (AES-256-GCM, key from the `AUTH_COOKIE_SECRET` server secret) lives in the
     `__Host-archetype-at` cookie, only so Server Components can call the API
     (`serverFetch`). The cookie lives no longer than the token itself;
   - the REFRESH token lives only in the `__Host-archetype-rt` cookie;
   - both cookies are `HttpOnly; Secure; SameSite=Strict; Path=/`, set and cleared
     together by the shell's session route handlers
     (`packages/core/auth/server/sessionHandler.ts`) — JavaScript can never read them.
     Never `localStorage`, `sessionStorage`, or a JS-readable cookie for either token;
     never put the refresh token in a JSON body or Redux; never commit a real
     `AUTH_COOKIE_SECRET`. Any other change to where auth state lives needs a dedicated
     security review.
8. **0 secrets in the bundle.** Only `NEXT_PUBLIC_*` values that are genuinely public
   may exist client-side; anything else belongs server-side only.
9. **Security headers are configured once, never per app.** HSTS/Permissions-Policy/
   Referrer-Policy/COOP/`X-Powered-By: off` live in `packages/next-config` (an app's
   `headers()` that redefines one fails the build). The **CSP** is nonce-based and set
   per request by each app's `proxy.ts` through `createAppProxy()` from
   `@archetype/core/proxy` — scripts run only with that request's nonce (no
   `'unsafe-inline'`). Extra hosts go in the `CSP_IMG_SRC` / `CSP_CONNECT_SRC` /
   `CSP_FRAME_SRC` runtime env vars, nowhere else.
   9b. **Every app has a `proxy.ts` built on `createAppProxy()`**: it also sends an
   anonymous visitor of a non-public page to `/login?returnTo=...` (an optimistic
   session-cookie check; `useWorkspaceSession()` catches a session that ends later).
   This is UX, not authorization — the backend still checks every call (#6). New public
   paths (a health route, a webhook) go in that app's `publicPaths`, explicitly.
10. A finding that needs the **backend or infrastructure team to confirm or act**
    (CORS config, cookie `SameSite`, rate limiting, route existence, deploy pipeline)
    gets a backend ticket (`docs/tasks/` in the Laravel repo), never a guess coded
    around it on the FE side.
11. **Never use `dangerouslySetInnerHTML`** with unsanitized content (ESLint blocks it
    and `innerHTML`/`outerHTML` assignment: `no-unsafe-html.js`) — if a real need ever
    appears (rendering HTML from a CMS/rich-text field), sanitize with a library built
    for it (e.g. DOMPurify) at the point of render, and give the reason in the
    `eslint-disable` comment next to the call; never trust that
    the source "should already be safe." Same bar for `eval()`/`new Function()` — no
    justified use case for either in a React app.
12. **Never build a redirect target from unsanitized user/URL input** (`router.push()`,
    `window.location`, a `Location`/`redirect` response). A redirect target from a URL
    param or form input (e.g. `returnTo`) goes through `sanitizeReturnPath()`
    (`packages/core/url/`), which only accepts a same-origin relative path.
13. **CSRF model**: browser -> Laravel calls are Bearer-only (`credentials: "omit"`),
    so no cookie rides on them and CSRF doesn't apply there. The only cookie-reachable
    endpoints are this app's own `/api/session/*` routes, defended by a static custom
    header (`x-archetype-session`) + an `Origin` check + `SameSite=Strict` (RFC 10017
    §6.1.3.3) — keep all 3. Laravel's own CSRF/CORS settings are still tracked in
    backend tickets IAM/002/IAM/003.
14. **`NEXT_PUBLIC_*` env vars are baked into the client bundle at build time** — this
    is a compile-time substitution, not a runtime secret boundary. Never name a
    genuinely sensitive value with that prefix on the assumption "it's fine, nobody
    will look"; treat the prefix itself as the one-way decision that it's public.
15. **Don't add a third-party script, font, or analytics tag** without checking it
    against the CSP (`buildContentSecurityPolicy()` in `packages/core/proxy`) first — a
    tag that needs a new origin requires a deliberate CSP change
    and a documented reason, not a silent addition that would otherwise just fail
    silently in the browser console.
