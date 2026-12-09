import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";
import { nextDevPort, referenceDeps } from "./create-module/port";
import { basePathFor } from "./generate-infra/module-info";
import {
  packageJsonTemplate,
  tsconfigTemplate,
  eslintConfigTemplate,
  nextConfigTemplate,
  envTsTemplate,
  vitestConfigTemplate,
  vitestSetupTemplate,
  playwrightConfigTemplate,
  gitignoreTemplate,
} from "./create-module/templates/config";
import {
  globalsCssTemplate,
  providersTemplate,
  proxyTemplate,
  fontsTemplate,
  layoutTemplate,
  pageTemplate,
  notFoundTemplate,
  robotsTxtTemplate,
  healthRouteTemplate,
  messagesEnTemplate,
  messagesViTemplate,
} from "./create-module/templates/app-source";
import { readmeTemplate, moduleRootReadme, moduleDirReadme } from "./create-module/templates/docs";

/**
 * Scaffolds a new Next.js module app (apps/<name>/) with the same real, verified
 * structure as apps/it-ticket - the ~15-step manual process documented in
 * setup-tu-zero-archetype-frontend.md (Laravel repo) Step 17, now automated so it
 * can't be copy-pasted wrong between teams (see
 * audit-nextjs-core-principal-architect-2026-11-26.md, finding SCALE-6).
 *
 * Deliberately does NOT scaffold fake business logic (a placeholder Redux slice,
 * a placeholder domain file, a placeholder E2E test asserting nothing real) - that
 * exact pattern (apps/it-ticket's now-dead ticketSlice.statusFilter) was itself flagged
 * as dead code in the audit above (finding D-9). It scaffolds working INFRASTRUCTURE
 * (env validation, lint, build, basePath, test runner config) and leaves
 * modules/<name>/{domain,store,components,types,mocks,messages}/ as documented empty
 * directories for the first real feature to fill in.
 *
 * This file is ONLY the CLI entry point + orchestration (main()) - the actual template
 * content lives in ./create-module/templates/{config,app-source,docs}.ts (grouped by
 * what KIND of file each one generates - config files, app/ source files, docs), and
 * the port/dependency-version resolution logic lives in ./create-module/port.ts.
 * Deliberately kept at THIS exact path (not create-module/index.ts) so every existing
 * reference to `scripts/create-module.ts` - this repo's own package.json
 * "create-module" script, CONTRIBUTING.md, .claude/rules/general.md, CLAUDE.md,
 * docs/HANDBOOK.md - stays correct with 0 doc churn from this reorganization.
 *
 * Usage:
 *   pnpm exec tsx scripts/create-module.ts <name>
 *   pnpm exec tsx scripts/create-module.ts <name> --zone standalone --domain <domain>
 *
 * After running, finish by hand (deliberately NOT automated - see main()'s printed
 * next steps): add the module to modules.config.ts (this script does that part too,
 * but always re-check the diff), then `pnpm install && pnpm run generate-infra`.
 */

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function parseArgs(): { name: string; zone: "internal" | "standalone"; domain?: string } {
  const args = process.argv.slice(2);
  const name = args[0];
  if (!name || name.startsWith("--")) {
    console.error(
      "Usage: pnpm exec tsx scripts/create-module.ts <name> [--zone standalone --domain <domain>]",
    );
    process.exit(1);
  }
  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    console.error(
      `Invalid module name "${name}" - must be lowercase kebab-case (e.g. "hrm", "abi-report").`,
    );
    process.exit(1);
  }
  if (existsSync(join(ROOT, "apps", name))) {
    console.error(`apps/${name} already exists - refusing to overwrite.`);
    process.exit(1);
  }

  const zoneIndex = args.indexOf("--zone");
  const zone = zoneIndex !== -1 ? args[zoneIndex + 1] : "internal";
  if (zone !== "internal" && zone !== "standalone") {
    console.error(`--zone must be "internal" or "standalone", got "${zone}"`);
    process.exit(1);
  }

  const domainIndex = args.indexOf("--domain");
  const domain = domainIndex !== -1 ? args[domainIndex + 1] : undefined;
  if (zone === "standalone" && !domain) {
    console.error("--zone standalone requires --domain <domain>");
    process.exit(1);
  }

  return { name, zone, domain };
}

const WORKSPACE_DIR = join(ROOT, "packages/shared/ui/layout/workspace");

/** Inserts `text` before every `anchor` in `file`; fails loudly when the anchor is gone. */
async function insertBeforeAnchor(file: string, anchor: string, text: string): Promise<void> {
  const source = readFileSync(file, "utf8");
  if (!source.includes(anchor)) {
    throw new Error(`Anchor "${anchor.trim()}" not found in ${file} - add the entry by hand.`);
  }
  writeFileSync(file, await format(file, source.split(anchor).join(text + anchor)));
}

/**
 * Adds the module to the shared workspace chrome: its zone, one page (`path`: its
 * basePath, or its domain for a standalone module) and two message keys per locale.
 * Without it the generated providers.tsx doesn't type-check (unknown zone).
 */
async function registerWorkspacePage(name: string, pascalName: string, path: string) {
  const camelName = pascalName.charAt(0).toLowerCase() + pascalName.slice(1);
  await insertBeforeAnchor(
    join(WORKSPACE_DIR, "pages.ts"),
    "  // create-module inserts new zones above this line.",
    `  "${name}",\n`,
  );
  await insertBeforeAnchor(
    join(WORKSPACE_DIR, "pages.ts"),
    "  // create-module inserts new pages above this line.",
    `  {\n    id: "${name}",\n    zone: "${name}",\n    path: "${path}",\n    icon: House,\n    labelKey: "nav${pascalName}",\n    descriptionKey: "${camelName}PageDescription",\n  },\n`,
  );
  await insertBeforeAnchor(
    join(WORKSPACE_DIR, "messages.ts"),
    "  // create-module inserts new page labels above this line.",
    `  nav${pascalName}: "${pascalName}",\n  ${camelName}PageDescription: "${pascalName}",\n`,
  );
  console.log(`  registered the page in packages/shared/ui/layout/workspace`);
}

function pascalCase(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

async function format(filePath: string, content: string): Promise<string> {
  const fileInfo = await prettier.getFileInfo(filePath);
  if (!fileInfo.inferredParser) return content;
  const config = await prettier.resolveConfig(filePath);
  return prettier.format(content, { ...config, filepath: filePath });
}

async function write(path: string, content: string): Promise<void> {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await format(path, content));
  console.log(`  wrote ${path.replace(ROOT + "/", "")}`);
}

async function main() {
  const { name, zone, domain } = parseArgs();
  const pascalName = pascalCase(name);
  const port = nextDevPort(zone);
  const appDir = join(ROOT, "apps", name);

  console.log(`Scaffolding apps/${name} (zone: ${zone}${domain ? `, domain: ${domain}` : ""})...`);

  const deps = referenceDeps(["next", "react", "react-dom"]);
  const devDeps = referenceDeps([
    "@tailwindcss/turbopack",
    "@playwright/test",
    "@testing-library/jest-dom",
    "@testing-library/react",
    "@types/node",
    "@types/react",
    "@types/react-dom",
    "@vitejs/plugin-react",
    "eslint",
    "eslint-config-next",
    "jsdom",
    "msw",
    "tailwindcss",
    "typescript",
    "vitest",
  ]);

  await write(join(appDir, "package.json"), packageJsonTemplate({ name, port, deps, devDeps }));
  await write(join(appDir, "tsconfig.json"), tsconfigTemplate());
  await write(join(appDir, "eslint.config.mjs"), eslintConfigTemplate());
  await write(join(appDir, "next.config.ts"), nextConfigTemplate(zone));
  await write(join(appDir, "env.ts"), envTsTemplate());
  await write(join(appDir, "vitest.config.ts"), vitestConfigTemplate());
  await write(join(appDir, "vitest.setup.ts"), vitestSetupTemplate());
  await write(
    join(appDir, "playwright.config.ts"),
    playwrightConfigTemplate(
      port,
      // The SAME basePath rule generate-infra applies (internal -> "/<name>"), not a 2nd copy.
      basePathFor(zone === "internal" ? { name, zone } : { name, zone, domain: domain ?? "" }) ??
        "",
    ),
  );
  await write(join(appDir, ".gitignore"), gitignoreTemplate());
  await write(join(appDir, "README.md"), readmeTemplate(name, pascalName, zone));

  await write(join(appDir, "app/layout.tsx"), layoutTemplate(name, pascalName));
  await write(join(appDir, "app/fonts.ts"), fontsTemplate());
  await write(join(appDir, "app/page.tsx"), pageTemplate(pascalName));
  await write(join(appDir, "app/not-found.tsx"), notFoundTemplate());
  await write(join(appDir, "app/globals.css"), globalsCssTemplate());
  await write(join(appDir, "app/providers.tsx"), providersTemplate(name, zone === "internal"));
  await write(join(appDir, "proxy.ts"), proxyTemplate());
  await write(join(appDir, "app/messages/en.ts"), messagesEnTemplate());
  await write(join(appDir, "app/messages/vi.ts"), messagesViTemplate());
  await write(join(appDir, "public/robots.txt"), robotsTxtTemplate());
  await write(join(appDir, "app/api/health/route.ts"), healthRouteTemplate());

  await write(join(appDir, `modules/${name}/README.md`), moduleRootReadme(name));
  for (const dir of ["domain", "store", "components", "types", "mocks", "messages"]) {
    await write(join(appDir, `modules/${name}/${dir}/README.md`), moduleDirReadme(dir));
  }

  // Anchored insert into modules.config.ts - fails loudly instead of silently
  // corrupting the file if the anchor comment ever changes or is missing.
  const configPath = join(ROOT, "modules.config.ts");
  const configSource = readFileSync(configPath, "utf8");
  const anchor = "  // Add new modules here as they're migrated - e.g.:";
  if (!configSource.includes(anchor)) {
    console.error(
      `\nCould not find the expected anchor comment in modules.config.ts - add this module's entry by hand:`,
    );
    console.error(
      zone === "internal"
        ? `  { name: "${name}", zone: "internal" },`
        : `  { name: "${name}", zone: "standalone", domain: "${domain}" },`,
    );
  } else {
    const entry =
      zone === "internal"
        ? `  { name: "${name}", zone: "internal" },\n`
        : `  { name: "${name}", zone: "standalone", domain: "${domain}" },\n`;
    const updated = configSource.replace(anchor, entry + anchor);
    writeFileSync(configPath, await format(configPath, updated));
    console.log(`  updated modules.config.ts`);
  }

  await registerWorkspacePage(
    name,
    pascalName,
    zone === "internal" ? `/${name}` : `https://${domain}/`,
  );

  console.log(`\nDone. Next steps (not automated - review before running):`);
  console.log(`  1. Check the modules.config.ts and packages/shared/ui/layout/workspace diffs`);
  console.log(`     (give the page a real icon, description and Vietnamese label there)`);
  console.log(`  2. pnpm install`);
  console.log(`  3. pnpm run generate-infra`);
  console.log(`  4. pnpm --filter @archetype/${name} run build   # should pass immediately`);
}

main();
