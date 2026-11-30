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
  return `process.env.${envVarName(mod.name)} ?? "http://localhost:3101"`;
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
