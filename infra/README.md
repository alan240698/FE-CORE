# Build and deploy per environment

No real host is committed. Every environment (staging, pre-production, production...)
supplies its own values at build and deploy time; the same commit builds for all of them.

## What differs per environment, and where it is set

| Value                                                                                                                                              | When         | How                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`                                                                                                                         | image build  | `--build-arg` - **required**, the build fails without it                                                                                                                   |
| Other `NEXT_PUBLIC_*` (auth methods, sign-in, time zone, feature flags)                                                                            | image build  | `--build-arg` - optional, defaults from `environments.config.ts` / `feature-flags.config.ts`                                                                               |
| `REGISTRY`, `IMAGE_TAG`                                                                                                                            | stack deploy | shell env - **required**, the deploy fails without them                                                                                                                    |
| `AUTH_REFRESH_TOKEN_TTL_SECONDS`, `AUTH_TRUSTED_PROXY_HOPS`, `CSP_*_SRC`                                                                           | stack deploy | shell env - optional, defaults from `environments.config.ts`; no rebuild                                                                                                   |
| `TRAEFIK_ENTRYPOINT`, `TRAEFIK_CERT_RESOLVER`, `TRAEFIK_NETWORK`, `REPLICAS`, `CPU_LIMIT`, `MEMORY_LIMIT`, `CPU_RESERVATION`, `MEMORY_RESERVATION` | stack deploy | shell env - optional, defaults in `STACK_SETTINGS` (`scripts/generate-infra/templates/swarm-stack.ts`)                                                                     |
| `ZONE_URL_<MODULE>` (shell only, e.g. `ZONE_URL_IT_TICKET`)                                                                                        | stack deploy | shell env - optional, defaults to the module's service on the shared network (`http://it-ticket-web:3000`); must be a bare http(s) origin, the shell refuses anything else |
| `auth_cookie_secret`                                                                                                                               | once/cluster | Docker secret - use a different one per environment                                                                                                                        |

`NEXT_PUBLIC_*` values are compiled into the browser bundle, so **an image belongs to one
environment**. Tag (or push) it per environment, e.g. `<sha>-staging` and `<sha>-prod`,
so a deploy can never pull another environment's image.

## Commands

Once per cluster (names must match the stacks: the secret is `auth_cookie_secret`, the
network `traefik-public` unless `TRAEFIK_NETWORK` says otherwise):

```bash
openssl rand -base64 32 | docker secret create auth_cookie_secret -
docker network create --driver overlay --opt encrypted traefik-public
```

Per release: build context is always the repo root; images are named `<app>-web`.

```bash
docker build -f apps/shell/Dockerfile \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.staging.example.com \
  -t "$REGISTRY/shell-web:$IMAGE_TAG" .
docker push "$REGISTRY/shell-web:$IMAGE_TAG"
# same for every app under apps/ (it-ticket-web, ...)

REGISTRY=registry.example.com IMAGE_TAG=<sha>-staging REPLICAS=1 \
  docker stack deploy -c infra/swarm/shell.yml shell
REGISTRY=registry.example.com IMAGE_TAG=<sha>-staging \
  docker stack deploy -c infra/swarm/it-ticket.yml it-ticket
```

Check a stack file before deploying: `REGISTRY=... IMAGE_TAG=... docker stack config -c
infra/swarm/shell.yml` (it fails when `REGISTRY` or `IMAGE_TAG` is unset). `IMAGE_TAG` is
also passed as `RELEASE_SHA`, reported as `version` by each app's `/api/health`.

The stacks and Dockerfiles are generated (`pnpm run generate-infra`) from
`modules.config.ts`, `environments.config.ts` and `feature-flags.config.ts` - never edit
them by hand.

## Caches

- **Docker**: changing a `--build-arg` rebuilds from that step on; no manual clearing.
- **Turborepo** (local `pnpm run build`): `NEXT_PUBLIC_*` values are part of the cache key,
  so a build for another environment never reuses the wrong output. When in doubt:
  `pnpm exec turbo run build --force`.
- **Local dev**: after changing `.env.local`, restart `pnpm dev`. If the dev server keeps
  reloading, stop it and delete `apps/<app>/.next`.

## Domain-independent by design

- Routing: the shell and internal modules match on path only (no `Host()` rule), so any
  domain works. Sign-in redirects, cookies (`__Host-`) and the session routes' CSRF check
  use the request's own host.
- CSP: `connect-src` is derived from `NEXT_PUBLIC_API_BASE_URL` of that build.

## Outside this repo, per environment

- **HTTPS everywhere, staging included.** Images run with `NODE_ENV=production`, so the
  session cookies are `Secure` and `__Host-` prefixed; browsers drop them over plain
  `http://` (localhost aside) and sign-in silently fails.
- The backend allows the environment's frontend origin (CORS) and its SSO return URL
  (`https://<frontend host>/auth/sso/callback`) in the identity provider.
- **Encrypt the overlay network** (`docker network create --driver overlay --opt encrypted
traefik-public`): the shell talks to the modules over plain `http://` inside it, session
  cookies included, and Swarm doesn't encrypt overlay traffic between nodes by default.
- DNS, TLS certificate and Traefik exist on the cluster (entrypoint, certificate resolver
  and network names: the `TRAEFIK_*` variables above).

## Limits to know

- **One environment per Swarm cluster.** Routers have no `Host()` rule and fixed names, so
  two environments on the same cluster and Traefik would collide. Sharing a cluster needs
  a per-environment host rule first.
- Everything not listed above (container port, health path, service aliases, secret
  name, update/rollback strategy) is a contract between the image and the stacks, the
  same in every environment - not configurable on purpose.
- **Standalone modules** (none yet) take their domain from `modules.config.ts`, one value
  for all environments. The first one needs that domain made per-environment.
