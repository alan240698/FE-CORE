import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";
import { modules } from "../modules.config";
import type { ModuleConfig } from "../modules.config";
import { sharedEnvironment } from "../environments.config";
import { featureFlagDefaults } from "../feature-flags.config";

/**
 * Reads modules.config.ts (the single source of truth) and generates:
 *   1. apps/shell/zone-routes.generated.js - a plain data table (prefix -> origin) for
 *      EVERY module, read by the HAND-WRITTEN apps/shell/proxy.ts (not by
 *      next.config.ts's `rewrites()` - see that file's doc comment for why: an
 *      "internal" module's destination depends on an env var that must stay swappable
 *      per deployment without rebuilding the Docker image, and `rewrites()`'s return
 *      value gets PERMANENTLY FROZEN into the build output under `output: "standalone"`
 *      - confirmed 2026-11-30 by a real build-once/run-with-different-env test, see
 *      docker-implementation-2026-11-30.md, repo
 *      archetype-intranet-new. Proxy's function body is preserved as real
 *      executable code in that same build output, so a `process.env` read inside it
 *      stays genuinely dynamic per request, confirmed the same way).
 *   2. apps/<module>/base-path.generated.js - for every "internal" module ONLY, the
 *      Next.js `basePath` that module's OWN next.config.ts must apply. REQUIRED by
 *      Next.js Multi-Zones: shell's proxy (point 1 above) forwards "/<module>/:path*"
 *      straight through to the module's origin at the SAME path - so the module must itself
 *      serve everything (pages AND its own _next/static/* assets) under that same
 *      "/<module>" prefix, or those requests 404 once routed through the shell (this
 *      was a real, confirmed-but-unnoticed bug: it never shows up when building/running
 *      a module standalone, only when actually proxied through the shell). "standalone"
 *      modules own their own domain's root, so they never get this file.
 *   3. apps/<app>/.env.example - for EVERY Next.js app (every dir under apps/, not just
 *      business modules - this also covers "shell", which has no entry in
 *      modules.config.ts at all), from environments.config.ts (the SSOT for shared
 *      env VALUES, as opposed to modules.config.ts which is the SSOT for routing).
 *   4. infra/swarm/<module>.yml - a Docker Swarm stack file for EVERY module
 *      (every module gets its own deployable service regardless of zone - see
 *      best-practice-structure.md's foundational principle). The ONLY thing that
 *      differs by zone is the Traefik routing label AND the healthcheck path inside the
 *      file (an "internal" module's own routes, including /api/health, live under its
 *      basePath - see point 2 above).
 *   5. apps/<app>/Dockerfile - for EVERY Next.js app (every dir under apps/, same
 *      universe as point 3 - this also covers "shell"), a multi-stage Docker build
 *      (`turbo prune --docker` -> install -> build -> minimal runtime image). Used to
 *      be 2 hand-written, 99%-identical files (confirmed by diffing them) - moved to
 *      codegen for the same reason every other per-app infra file here is codegen: a
 *      3rd app (a new business module) must get a CORRECT Dockerfile automatically,
 *      not by copy-pasting and editing an existing one by hand. See
 *      docker-implementation-2026-11-30.md (repo archetype-intranet-new) for the real
 *      bugs found and fixed while building and running these images for the first time.
 *
 * Run with: pnpm run generate-infra
 * CI check (fails if committed files are stale): pnpm run generate-infra -- --check
 *
 * Per the project's own research (audit-best-practice-structure.md section on
 * codegen patterns): generated files are COMMITTED to git (reviewable diff), with
 * this --check mode run in CI to catch drift - never generate silently at deploy time.
 */

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CHECK_MODE = process.argv.includes("--check");

function envVarName(moduleName: string): string {
  return `ZONE_URL_${moduleName.toUpperCase().replace(/-/g, "_")}`;
}

/** Each "internal" module's own local-dev port - 3101 + its position among "internal"
 * zone modules (it-ticket, the only one today, is index 0 -> 3101). The SAME scheme
 * scripts/create-module/port.ts's nextDevPort() uses when scaffolding a brand new module -
 * BOTH now count "internal" zone modules in modules.config.ts itself (fixed
 * 2026-12-01: nextDevPort() used to count apps/ directories instead, which silently
 * disagreed with this formula the moment an "internal" and a "standalone" module were
 * interleaved - see nextDevPort()'s own doc comment for the concrete mismatch this
 * caused). Kept as ONE shared formula (same counting basis in both places) so a 2nd
 * internal module's own "dev" script and shell's fallback for THAT module never drift
 * apart - confirmed this WOULD have silently drifted: the module doc comment below
 * used to hardcode "3101" for every module regardless of name, which only ever worked
 * because exactly 1 internal module has ever existed. "standalone" modules don't need
 * this (never proxied through shell locally the same way - they own their own domain). */
function devPortFor(mod: ModuleConfig): number {
  const internalModules = modules.filter((m) => m.zone === "internal");
  const index = internalModules.findIndex((m) => m.name === mod.name);
  return 3101 + index;
}

/** The body of the `resolveOrigin()` function apps/shell/proxy.ts calls for this
 * module, as literal JS source text (NOT evaluated here - see generateZoneRoutes()). */
function resolveOriginBody(mod: ModuleConfig): string {
  if (mod.zone === "standalone") {
    // A fixed domain - genuinely safe to bake at build time, unlike the internal case
    // below (no env var involved), but written as a function for the same uniform
    // shape apps/shell/proxy.ts expects for every module regardless of zone.
    return `"https://${mod.domain}"`;
  }
  // Internal module: destination origin comes from an env var READ AT REQUEST TIME
  // (points at wherever that module's container actually runs - differs between
  // dev/staging/prod and even between a bare-VM PM2 setup and a real Swarm service),
  // falling back to a sane local-dev default so `pnpm run dev` works without extra
  // setup. Deliberately a function, not a value - see this file's module doc comment
  // point 1 for why evaluating this once at build time would be a real bug.
  return `process.env.${envVarName(mod.name)} ?? "http://localhost:${devPortFor(mod)}"`;
}

/** The Next.js `basePath` an "internal" module must serve itself under - `null` for
 * "standalone" modules, which own the root of their own domain instead. */
function basePathFor(mod: ModuleConfig): string | null {
  return mod.zone === "internal" ? `/${mod.name}` : null;
}

/** Where /api/health actually lives for this module - under its basePath for
 * "internal" modules, at the root for "standalone" modules. Swarm's healthcheck hits
 * the container directly on its own port, so it must know the real path. */
function healthCheckPath(mod: ModuleConfig): string {
  const basePath = basePathFor(mod);
  return basePath ? `${basePath}/api/health` : "/api/health";
}

function generateBasePathFile(mod: ModuleConfig): string {
  const basePath = basePathFor(mod);
  return `// AUTO-GENERATED by scripts/generate-infra.ts from modules.config.ts - DO NOT EDIT BY HAND.
// Re-run "pnpm run generate-infra" after changing modules.config.ts.
//
// REQUIRED for Next.js Multi-Zones: this module's own next.config.ts MUST pass this
// value as "basePath" to withBaseConfig() - otherwise its pages and _next/static/*
// assets 404 once proxied through the shell (see generate-infra.ts's module doc comment).

module.exports = "${basePath}";
`;
}

/** Every Next.js app directory under apps/ - discovered from the filesystem, not from
 * modules.config.ts, because "shell" is an app but not a business module. */
function appDirs(): string[] {
  return readdirSync(join(ROOT, "apps"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function generateEnvExample(): string {
  const envLines = Object.entries(sharedEnvironment).map(([key, value]) => `${key}=${value}`);
  const flagLines = Object.entries(featureFlagDefaults).map(([key, value]) => `${key}=${value}`);
  return `# AUTO-GENERATED by scripts/generate-infra.ts from environments.config.ts and
# feature-flags.config.ts - DO NOT EDIT BY HAND. Re-run "pnpm run generate-infra" after
# changing either of those files.
${envLines.join("\n")}

# Feature flags - see feature-flags.config.ts
${flagLines.join("\n")}
`;
}

function generateZoneRoutes(): string {
  const rules = modules
    .map(
      (mod) => `  {
    prefix: "/${mod.name}",
    resolveOrigin: () => ${resolveOriginBody(mod)},
  }`,
    )
    .join(",\n");

  return `// AUTO-GENERATED by scripts/generate-infra.ts from modules.config.ts - DO NOT EDIT BY HAND.
// Re-run "pnpm run generate-infra" after changing modules.config.ts.
//
// Read by the HAND-WRITTEN apps/shell/proxy.ts - see this script's own module doc
// comment (point 1) for why this is a plain data table consumed by Proxy, not a
// next.config.ts \`rewrites()\` config.

/** @type {Array<{ prefix: string, resolveOrigin: () => string }>} */
module.exports = [
${rules}
];
`;
}

function generateSwarmStack(mod: ModuleConfig): string {
  // Plain backtick, no backslash needed - YAML double-quoted strings don't treat
  // backtick as special, so a literal `\`` in the generated file is actually WRONG
  // YAML (confirmed by a real prettier parse error when this was escaped as \\\`).
  const traefikRule =
    mod.zone === "standalone" ? `Host(\`${mod.domain}\`)` : `PathPrefix(\`/${mod.name}\`)`;
  const healthPath = healthCheckPath(mod);

  return `# AUTO-GENERATED by scripts/generate-infra.ts from modules.config.ts - DO NOT EDIT BY HAND.
# Re-run "pnpm run generate-infra" after changing modules.config.ts.
# zone: ${mod.zone}${mod.zone === "standalone" ? ` (domain: ${mod.domain})` : " (path-based, same domain as shell)"}

version: "3.8"

services:
  ${mod.name}-web:
    image: registry.archetype-group.com/${mod.name}-web:\${IMAGE_TAG}
    networks:
      - traefik-public
    deploy:
      replicas: 2
      update_config:
        order: start-first
        failure_action: rollback
        delay: 5s
        monitor: 20s
      rollback_config:
        order: start-first
      restart_policy:
        condition: any
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
        reservations:
          cpus: "0.25"
          memory: 256M
      labels:
        - "traefik.enable=true"
        - "traefik.http.routers.${mod.name}.rule=${traefikRule}"
        - "traefik.http.routers.${mod.name}.entrypoints=websecure"
        - "traefik.http.routers.${mod.name}.tls.certresolver=myresolver"
        - "traefik.http.services.${mod.name}.loadbalancer.server.port=3000"
        - "traefik.http.services.${mod.name}.loadbalancer.healthcheck.path=${healthPath}"
        - "traefik.http.services.${mod.name}.loadbalancer.healthcheck.interval=10s"
        - "traefik.http.services.${mod.name}.loadbalancer.healthcheck.timeout=3s"
    healthcheck:
      # "127.0.0.1", NOT "localhost" - confirmed by a real Alpine container test
      # (2026-11-30): musl's getaddrinfo resolves "localhost" to ::1 first (the
      # container's /etc/hosts lists it before 127.0.0.1), but the Next.js standalone
      # server only binds 0.0.0.0 (IPv4), so "wget http://localhost:..." gets
      # "Connection refused" even though the server is healthy - see
      # docker-implementation-2026-11-30.md, repo
      # archetype-intranet-new.
      test: ["CMD", "wget", "--spider", "-q", "http://127.0.0.1:3000${healthPath}"]
      interval: 10s
      timeout: 3s
      retries: 3
      start_period: 15s

networks:
  traefik-public:
    external: true
`;
}

// Pin the SAME version as root package.json's "turbo" devDependency resolves to today
// (^2.3.3 -> 2.11.13 at the time this constant was introduced) - bump this alongside
// that file. Used in generateDockerfile() below, downloaded as a checksum-verified
// binary (the same approach Turborepo's own official Docker guide uses -
// https://turborepo.dev/repo/docs/guides/tools/docker - not `npm install -g turbo`,
// which only relies on npm registry integrity rather than a pinned, independently
// verifiable checksum) - no monorepo-wide `pnpm install` needed for the `turbo prune`
// step either way (confirmed empirically against a clean `git archive` checkout).
const TURBO_VERSION = "2.11.13";

// Pinned to an EXACT patch (not just "24", unlike .nvmrc/CI's setup-node step, which
// stay loose on purpose for local dev/CI convenience) - this is specifically about
// reproducible PRODUCTION artifacts: an unpinned `node:24-alpine` tag can silently
// shift to a different patch release between 2 builds of the identical source, with
// nothing in the diff showing why. Matches Next.js's own official Docker example
// pattern (`ARG NODE_VERSION=24.13.0-slim`, pinned + overridable). Bump deliberately
// (not automatically) - re-verify the full Docker test in
// docker-implementation-2026-11-30.md (repo archetype-intranet-new) after bumping.
const NODE_VERSION = "24.22.3";

/** Builds a multi-stage Dockerfile for 1 Next.js app (`appName` = its directory name
 * under apps/, e.g. "shell" or "it-ticket") - `healthPath` is this app's real
 * `/api/health` path (with basePath prefix for an "internal" module, root for "shell"
 * or a "standalone" module - see healthCheckPath()). Identical in shape for every app;
 * this used to be 2 hand-written, 99%-identical files until a real diff confirmed
 * that (see this file's module doc comment, point 5). */
function generateDockerfile(appName: string, healthPath: string): string {
  const pkgName = `@archetype/${appName}`;
  const buildTimeVars = [
    ...Object.entries(sharedEnvironment),
    ...Object.entries(featureFlagDefaults),
  ];
  const argLines = buildTimeVars.map(([key, value]) => `ARG ${key}=${value}`).join("\n");
  const envLines = buildTimeVars.map(([key]) => `ENV ${key}=\${${key}}`).join("\n");

  return `# syntax=docker/dockerfile:1.7
# AUTO-GENERATED by scripts/generate-infra.ts from modules.config.ts/environments.config.ts/
# feature-flags.config.ts - DO NOT EDIT BY HAND. Re-run "pnpm run generate-infra" after
# changing any of those files.

# Build context MUST be the monorepo root (docker build -f apps/${appName}/Dockerfile .)
# - this image needs the whole workspace visible to prune/install correctly, exactly
# like \`turbo run build\` itself needs the repo root as its working directory.

# Pinned to an exact patch (not a floating "24-alpine" tag) for reproducible production
# artifacts - override with --build-arg for a deliberate, reviewable bump only.
ARG NODE_VERSION=${NODE_VERSION}

# ---- Stage 1: prune the monorepo down to just what ${pkgName} needs ----
# \`turbo prune\` reads package.json/pnpm-lock.yaml directly - it needs 0 node_modules
# installed to run, so this stage never runs \`pnpm install\` at all (confirmed
# empirically against a clean \`git archive\` checkout before this generator was written).
FROM node:\${NODE_VERSION}-alpine AS pruner
WORKDIR /app
RUN apk add --no-cache curl
# Checksum-verified binary download (the same approach as Turborepo's own official
# Docker guide, not \`npm install -g turbo\`) - detects the real build architecture via
# \`uname -m\`, not a Docker buildx platform arg, so this works correctly even for a
# locally-run \`docker build\` with no buildx platform specified.
ARG TURBO_VERSION=${TURBO_VERSION}
RUN set -eu; \\
  case "$(uname -m)" in \\
    x86_64) target=x86_64-unknown-linux-musl ;; \\
    aarch64) target=aarch64-unknown-linux-musl ;; \\
    *) echo "Unsupported architecture: $(uname -m)" >&2; exit 1 ;; \\
  esac; \\
  archive="turbo-$TURBO_VERSION-$target.tar.gz"; \\
  release="https://github.com/vercel/turborepo/releases/download/v$TURBO_VERSION"; \\
  cd /tmp; \\
  curl -fsSL "$release/SHA256SUMS" -o SHA256SUMS; \\
  curl -fsSL "$release/$archive" -o "$archive"; \\
  awk -v name="$archive" '$2 == name && NF == 2 { print }' SHA256SUMS > turbo-checksum; \\
  [ "$(wc -l < turbo-checksum)" -eq 1 ]; \\
  sha256sum -c turbo-checksum; \\
  tar -xzf "$archive" -C /usr/local/bin turbo; \\
  chmod 755 /usr/local/bin/turbo; \\
  rm SHA256SUMS turbo-checksum "$archive"
COPY . .
ENV TURBO_TELEMETRY_DISABLED=1
RUN turbo prune ${pkgName} --docker

# ---- Stage 2: install deps (cached by lockfile) + build ----
FROM node:\${NODE_VERSION}-alpine AS installer
WORKDIR /app
# libc6-compat: required for Next.js's native deps (sharp, etc.) on Alpine - this is
# Next.js's own official Docker example's fix for musl-libc compatibility gaps, not
# specific to this repo.
RUN apk add --no-cache libc6-compat
RUN corepack enable
# json/ first (just package.json + the lockfile) - Docker layer cache for \`pnpm install\`
# only invalidates when a dependency actually changes, not on every source edit.
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN HUSKY=0 pnpm install --frozen-lockfile
# full/ second (the real pruned source) - overwrites nothing \`pnpm install\` needs again.
COPY --from=pruner /app/out/full/ .
# \`turbo prune\` only copies files belonging to a workspace package (apps/*, packages/*)
# - it does NOT trace arbitrary relative imports reaching outside that boundary, so the
# 3 root-level SSOT config files (environments.config.ts/feature-flags.config.ts/
# modules.config.ts - see root CLAUDE.md) are invisible to it. Copied unconditionally for
# every app, even one that doesn't import any of them directly today - a no-op cost that
# avoids a silent future build failure the moment an app's code starts importing one
# (confirmed real for @archetype/it-ticket's featureFlags.ts, see
# docker-implementation-2026-11-30.md, repo archetype-intranet-new).
COPY environments.config.ts feature-flags.config.ts modules.config.ts ./

# Build-time NEXT_PUBLIC_* values get baked into the client JS bundle - these are NOT
# secrets, but they ARE fixed at build time, not swappable at container start like a
# normal runtime env var (see audit-devops-deployment-2026-11-30.md finding #3, repo
# archetype-intranet-new, for why "which value the real build pipeline uses" matters).
# Defaults below come from environments.config.ts/feature-flags.config.ts - the same
# SSOT apps/${appName}/.env.example is generated from; override with --build-arg for a
# different environment (staging, etc.).
${argLines}
${envLines}
ENV NEXT_TELEMETRY_DISABLED=1
ENV TURBO_TELEMETRY_DISABLED=1

RUN pnpm exec turbo run build --filter=${pkgName}

# ---- Stage 3: minimal runtime image ----
# \`output: "standalone"\` (packages/next-config/index.js) traces only the files actually
# needed at runtime into .next/standalone - but it does NOT copy .next/static or
# public/ (a known Next.js standalone-output gap, not a mistake in this Dockerfile - the
# exact same manual-copy step is also needed when running
# \`node .next/standalone/.../server.js\` directly, outside Docker). Both are copied in
# explicitly below.
FROM node:\${NODE_VERSION}-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# This stage only ever runs \`node apps/${appName}/server.js\` - it never invokes npm,
# npx, or corepack, but the base node:\${NODE_VERSION}-alpine image bundles all 3 anyway.
# Confirmed by a real Trivy scan (2026-11-30): 0 vulnerabilities in Alpine's own OS
# packages and 0 in this app's actual dependency tree, but 6 HIGH CVEs in npm's OWN
# vendored node_modules (bundled inside the base image, unrelated to anything this app
# depends on) - removed here since they're dead weight AND unnecessary attack surface,
# not because any vulnerable code here is ever executed.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=installer --chown=nextjs:nodejs /app/apps/${appName}/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/${appName}/.next/static ./apps/${appName}/.next/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/${appName}/public ./apps/${appName}/public

USER nextjs
# Matches infra/swarm/${appName}.yml's Traefik loadbalancer.server.port label, if this
# app has one (every business module does; "shell" doesn't yet - see finding INFRA-1 in
# audit-devops-deployment-2026-11-30.md, repo archetype-intranet-new) - keep these in
# sync if either one ever changes.
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# "127.0.0.1", NOT "localhost" - confirmed by a real Alpine container test (2026-11-30):
# musl's getaddrinfo resolves "localhost" to ::1 first (this image's /etc/hosts lists it
# before 127.0.0.1), but the Next.js standalone server only binds 0.0.0.0 (IPv4), so
# "wget http://localhost:..." gets "Connection refused" even though the server is
# healthy - same fix applied to infra/swarm/<module>.yml's healthcheck (see this file's
# generateSwarmStack()). This HEALTHCHECK is for plain \`docker run\`/\`docker ps\` - Swarm
# uses its own \`healthcheck:\` block in that generated file instead.
HEALTHCHECK --interval=10s --timeout=3s --retries=3 --start-period=15s \\
  CMD wget --spider -q http://127.0.0.1:3000${healthPath} || exit 1

# If this app has its own apps/${appName}/proxy.ts (Next.js Proxy, formerly "Middleware")
# that reads a runtime env var (e.g. apps/shell/proxy.ts's ZONE_URL_<MODULE> - see that
# file's doc comment for why this must stay a runtime value, not a build arg), pass it
# with \`docker run -e ...\` / the Swarm stack file's env - a value baked in at build time
# would never reach it either way (see docker-implementation-2026-11-30.md, repo
# archetype-intranet-new).

CMD ["node", "apps/${appName}/server.js"]
`;
}

/**
 * Formats generated content with this repo's own Prettier config before writing -
 * otherwise `pnpm exec prettier --check .` (run in CI, see ci-frontend.yml) would
 * ALWAYS flag these files as unformatted, since hand-built template-string output
 * rarely matches Prettier's exact formatting rules by coincidence (confirmed with a
 * real prettier parse/format mismatch on the first version of this script).
 */
async function formatGenerated(filePath: string, content: string): Promise<string> {
  // Prettier has no parser for plain ".env" files (e.g. .env.example) - skip formatting
  // for those rather than letting prettier.format() throw "No parser could be inferred".
  const fileInfo = await prettier.getFileInfo(filePath);
  if (!fileInfo.inferredParser) return content;

  const config = await prettier.resolveConfig(filePath);
  return prettier.format(content, { ...config, filepath: filePath });
}

async function writeIfChanged(path: string, rawContent: string): Promise<boolean> {
  const content = await formatGenerated(path, rawContent);
  const existing = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (existing === content) return false;

  if (CHECK_MODE) {
    console.error(`✗ stale (or missing): ${path}`);
    return true;
  }

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`✓ wrote ${path}`);
  return true;
}

async function main() {
  let drift = false;

  drift =
    (await writeIfChanged(
      join(ROOT, "apps/shell/zone-routes.generated.js"),
      generateZoneRoutes(),
    )) || drift;

  for (const app of appDirs()) {
    drift =
      (await writeIfChanged(join(ROOT, `apps/${app}/.env.example`), generateEnvExample())) || drift;

    // "shell" (and any other app that's never a business module) has no modules.config.ts
    // entry, so it has no basePath - its health check lives at the plain root.
    const ownModule = modules.find((mod) => mod.name === app);
    const healthPath = ownModule ? healthCheckPath(ownModule) : "/api/health";
    drift =
      (await writeIfChanged(
        join(ROOT, `apps/${app}/Dockerfile`),
        generateDockerfile(app, healthPath),
      )) || drift;
  }

  for (const mod of modules) {
    if (mod.zone === "internal") {
      drift =
        (await writeIfChanged(
          join(ROOT, `apps/${mod.name}/base-path.generated.js`),
          generateBasePathFile(mod),
        )) || drift;
    }

    drift =
      (await writeIfChanged(join(ROOT, `infra/swarm/${mod.name}.yml`), generateSwarmStack(mod))) ||
      drift;
  }

  if (CHECK_MODE && drift) {
    console.error(
      "\nGenerated infra files are out of date. Run `pnpm run generate-infra` and commit the result.",
    );
    process.exit(1);
  }
}

main();
