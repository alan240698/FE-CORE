# syntax=docker/dockerfile:1.7

# Build context MUST be the monorepo root (docker build -f apps/shell/Dockerfile .) -
# this image needs the whole workspace visible to prune/install correctly, exactly like
# `turbo run build` itself needs the repo root as its working directory.

# ---- Stage 1: prune the monorepo down to just what @archetype/shell needs ----
# `turbo prune` reads package.json/pnpm-lock.yaml directly - it needs 0 node_modules
# installed to run, so this stage never runs `pnpm install` at all (confirmed
# empirically against a clean `git archive` checkout before writing this file).
FROM node:24-alpine AS pruner
WORKDIR /app
# Pin the SAME version as root package.json's "turbo" devDependency resolves to today
# (^2.3.3 -> 2.11.13 at the time this was written) - bump this alongside that file.
RUN npm install -g turbo@2.11.13
COPY . .
RUN turbo prune @archetype/shell --docker

# ---- Stage 2: install deps (cached by lockfile) + build ----
FROM node:24-alpine AS installer
WORKDIR /app
# libc6-compat: required for Next.js's native deps (sharp, etc.) on Alpine - this is
# Next.js's own official Docker example's fix for musl-libc compatibility gaps, not
# specific to this repo.
RUN apk add --no-cache libc6-compat
RUN corepack enable
# json/ first (just package.json + the lockfile) - Docker layer cache for `pnpm install`
# only invalidates when a dependency actually changes, not on every source edit.
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN HUSKY=0 pnpm install --frozen-lockfile
# full/ second (the real pruned source) - overwrites nothing `pnpm install` needs again.
COPY --from=pruner /app/out/full/ .
# `turbo prune` only copies files belonging to a workspace package (apps/*, packages/*)
# - it does NOT trace arbitrary relative imports reaching outside that boundary, so the
# 3 root-level SSOT config files (environments.config.ts/feature-flags.config.ts/
# modules.config.ts - see root CLAUDE.md) are invisible to it. @archetype/shell doesn't
# import any of these directly today, but copied for the same reason every app's own
# .env.example is generated from them - keep every app's image self-consistent, and
# this is a no-op cost if a future shell feature ever adds a direct import (confirmed
# real for @archetype/it-ticket's featureFlags.ts - see that app's Dockerfile).
COPY environments.config.ts feature-flags.config.ts modules.config.ts ./

# Build-time NEXT_PUBLIC_* values get baked into the client JS bundle - these are NOT
# secrets, but they ARE fixed at build time, not swappable at container start like a
# normal runtime env var (see audit-devops-deployment-2026-11-30.md finding #3, repo
# archetype-intranet-new, for why "which value the real build pipeline uses" matters).
# Defaults below match apps/shell/.env.example; override with --build-arg for a
# different environment (staging, etc.).
ARG NEXT_PUBLIC_API_BASE_URL=https://api.archetype-group.com
ARG NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER=true
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER=${NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER}
ENV NEXT_TELEMETRY_DISABLED=1
ENV TURBO_TELEMETRY_DISABLED=1

RUN pnpm exec turbo run build --filter=@archetype/shell

# ---- Stage 3: minimal runtime image ----
# `output: "standalone"` (packages/next-config/index.js) traces only the files actually
# needed at runtime into .next/standalone - but it does NOT copy .next/static or
# public/ (a real, confirmed Next.js standalone-output gap, not a mistake in this
# Dockerfile). Both are copied in explicitly below.
FROM node:24-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=installer --chown=nextjs:nodejs /app/apps/shell/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/shell/.next/static ./apps/shell/.next/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/shell/public ./apps/shell/public

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# "127.0.0.1", NOT "localhost" - confirmed by a real Alpine container test (2026-11-30):
# musl's getaddrinfo resolves "localhost" to ::1 first (this image's /etc/hosts lists
# it before 127.0.0.1), but the Next.js standalone server only binds 0.0.0.0 (IPv4), so
# "wget http://localhost:..." gets "Connection refused" even though the server is
# healthy. This HEALTHCHECK is for plain `docker run`/`docker ps` - a real
# infra/swarm/shell.yml (not yet created - see finding INFRA-1 in
# audit-devops-deployment-2026-11-30.md, repo archetype-intranet-new) would need its
# own `healthcheck:` block doing the same thing.
HEALTHCHECK --interval=10s --timeout=3s --retries=3 --start-period=15s \
  CMD wget --spider -q http://127.0.0.1:3000/api/health || exit 1

# REQUIRED runtime env (not a build arg - read fresh by apps/shell/proxy.ts on every
# request, confirmed by a real build-once/run-with-different-env test - see that file's
# doc comment): ZONE_URL_IT_TICKET must point at wherever the it-ticket container/
# service is actually reachable from inside this container's network (e.g.
# http://it-ticket-web:3000 in the real Swarm overlay network - falls back to
# http://localhost:3101 only for local `pnpm run dev`, NOT valid here). Pass it with
# `docker run -e ZONE_URL_IT_TICKET=...` / the Swarm stack file's env.

CMD ["node", "apps/shell/server.js"]
