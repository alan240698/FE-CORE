import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";
import { modules } from "../modules.config";
import { healthCheckPath } from "./generate-infra/module-info";
import { generateZoneRoutes } from "./generate-infra/templates/zone-routes";
import { generateBasePathFile } from "./generate-infra/templates/base-path";
import { generateEnvExample } from "./generate-infra/templates/env-example";
import { generateSwarmStack } from "./generate-infra/templates/swarm-stack";
import { generateDockerfile } from "./generate-infra/templates/dockerfile";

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
 *
 * This file is ONLY the CLI entry point + main() orchestration (file discovery,
 * prettier-formatting, write-if-changed, --check mode) - the derived per-module facts
 * (port, origin, basePath, health path) live in ./generate-infra/module-info.ts, and
 * each generated file's actual template lives in
 * ./generate-infra/templates/{zone-routes,base-path,env-example,swarm-stack,
 * dockerfile}.ts (one file per generated-file KIND, same grouping scripts/create-module/
 * uses). Deliberately kept at THIS exact path (not generate-infra/index.ts) so every
 * existing reference to `scripts/generate-infra.ts` - this repo's own package.json
 * "generate-infra"/"generate-infra:check" scripts, ci-frontend.yml, CONTRIBUTING.md,
 * CLAUDE.md, docs/HANDBOOK.md, every generated file's own "AUTO-GENERATED by
 * scripts/generate-infra.ts" header - stays correct with 0 doc/output churn from this
 * reorganization.
 */

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CHECK_MODE = process.argv.includes("--check");

/** Every Next.js app directory under apps/ - discovered from the filesystem, not from
 * modules.config.ts, because "shell" is an app but not a business module. */
function appDirs(): string[] {
  return readdirSync(join(ROOT, "apps"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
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
      (await writeIfChanged(join(ROOT, `apps/${app}/.env.example`), generateEnvExample(app))) ||
      drift;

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
