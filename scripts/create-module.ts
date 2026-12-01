import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";
import { modules } from "../modules.config";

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

function pascalCase(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** Each zone's own port range, counted from modules.config.ts - the SAME source
 * generate-infra.ts's devPortFor() reads - NOT a directory count under apps/ (what this
 * used to do). That silently disagreed with devPortFor() the moment an "internal" and a
 * "standalone" module were interleaved: devPortFor() only counts "internal" zone
 * modules, so e.g. scaffolding order [it-ticket(internal), dml(standalone),
 * hrm(internal)] made this function return 3103 (3 directories) for hrm's own "dev"
 * script, while devPortFor() computed 3102 (hrm is the 2nd internal module) for the
 * shell proxy's fallback origin - a real port mismatch (confirmed by walking through
 * both formulas by hand, 2026-12-01), not just a theoretical one. Giving "standalone"
 * modules their own base (4101) removes the possibility of collision entirely, instead
 * of relying on that interleaving never happening - a "standalone" module never needs
 * to agree with any shell-proxy fallback (it owns its own domain, see
 * modules.config.ts), so any unique-per-zone scheme is enough for it. Reads
 * modules.config.ts BEFORE this module's own entry is appended to it (that happens
 * later, in main()) - so "existing" here really does mean "every OTHER module already
 * in that zone", matching what devPortFor() will compute for this module once
 * generate-infra.ts runs against the updated file. */
function nextDevPort(zone: "internal" | "standalone"): number {
  const base = zone === "internal" ? 3101 : 4101;
  const existing = modules.filter((mod) => mod.zone === zone).length;
  return base + existing;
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

/** The real app every scaffolded module's 3rd-party dependency VERSIONS are read from,
 * instead of this script keeping its own hand-copied literal - this used to write
 * "next": "16.4.6", "react": "19.3.0", "tailwindcss": "4.3.3"... as string literals
 * duplicated here, with nothing to catch them silently going stale the next time those
 * versions are bumped in the real apps (confirmed these 2 copies already existed with
 * 0 drift-check between them, 2026-12-01 - the exact same "hand-copied SSOT" pattern
 * already fixed once for env values, see environments.config.ts's own doc comment).
 * apps/it-ticket, not apps/shell - already this file's own reference implementation for
 * structure (see moduleRootReadme()/moduleDirReadme() above) and the only one that
 * depends on every package a new module needs (apps/shell has no "@playwright/test" -
 * it has no e2e/ suite). */
const REFERENCE_APP = "it-ticket";

/** Reads REFERENCE_APP's own package.json and returns the exact version string each
 * requested dependency name currently resolves to there - the single real source of
 * truth for what a new module scaffolds with, instead of a 2nd hand-maintained copy.
 * Throws loudly (never silently writing "undefined" into the scaffolded package.json)
 * if a requested name isn't actually one of REFERENCE_APP's own dependencies. */
function referenceDeps(names: string[]): Record<string, string> {
  const pkgPath = join(ROOT, "apps", REFERENCE_APP, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const all = { ...pkg.dependencies, ...pkg.devDependencies };

  const result: Record<string, string> = {};
  for (const name of names) {
    const version = all[name];
    if (!version) {
      throw new Error(
        `create-module.ts: apps/${REFERENCE_APP}/package.json has no "${name}" dependency - ` +
          `update referenceDeps()'s call site in packageJsonTemplate(), or check that ` +
          `apps/${REFERENCE_APP} still depends on it.`,
      );
    }
    result[name] = version;
  }
  return result;
}

function packageJsonTemplate(name: string, zone: "internal" | "standalone", port: number): string {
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

  return JSON.stringify(
    {
      name: `@archetype/${name}`,
      version: "0.1.0",
      private: true,
      scripts: {
        // Not a hardcoded "next dev -p <port>" - a real PORT env var (e.g.
        // `PORT=4000 pnpm run dev`) still overrides this default, see
        // scripts/dev-with-port.ts's own doc comment for why this needs a tiny wrapper
        // instead of inline shell syntax (cross-platform: Windows' cmd.exe doesn't
        // understand `${VAR:-default}`).
        dev: `tsx ../../scripts/dev-with-port.ts ${port} -- next dev`,
        build: "next build",
        start: "next start",
        lint: "eslint",
        "type-check": "tsc --noEmit",
        test: "vitest run",
        e2e: "playwright test",
      },
      dependencies: {
        "@archetype/core": "workspace:*",
        "@archetype/env-schema": "workspace:*",
        "@archetype/i18n": "workspace:*",
        "@archetype/next-config": "workspace:*",
        ...deps,
      },
      devDependencies: {
        "@archetype/eslint-config": "workspace:*",
        "@archetype/shared": "workspace:*",
        "@archetype/test-utils": "workspace:*",
        "@archetype/tailwind-config": "workspace:*",
        "@archetype/tsconfig": "workspace:*",
        ...devDeps,
      },
    },
    null,
    2,
  );
}

function tsconfigTemplate(): string {
  return JSON.stringify(
    {
      extends: "@archetype/tsconfig/nextjs.json",
      compilerOptions: { paths: { "@/*": ["./*"] } },
      include: [
        "next-env.d.ts",
        "**/*.ts",
        "**/*.tsx",
        ".next/types/**/*.ts",
        ".next/dev/types/**/*.ts",
        "**/*.mts",
      ],
      exclude: ["node_modules"],
    },
    null,
    2,
  );
}

function eslintConfigTemplate(): string {
  return `import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import archetypeRules from "@archetype/eslint-config";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...archetypeRules,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
`;
}

function nextConfigTemplate(zone: "internal" | "standalone"): string {
  if (zone === "internal") {
    return `import type { NextConfig } from "next";
import { withBaseConfig } from "@archetype/next-config";
// Generated from modules.config.ts by scripts/generate-infra.ts - run
// \`pnpm run generate-infra\` after changing which modules exist, never edit the
// generated file by hand. REQUIRED for Next.js Multi-Zones - see generate-infra.ts's
// module doc comment for why (shell's rewrite proxies this module's own basePath).
import generatedBasePath from "./base-path.generated.js";

// cacheComponents/partialPrefetching are INTENTIONALLY left disabled - conflicts with
// Redux Toolkit's dev middleware (see root CLAUDE.md rule 7).
const nextConfig: NextConfig = withBaseConfig({
  basePath: generatedBasePath,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
});

export default nextConfig;
`;
  }

  return `import type { NextConfig } from "next";
import { withBaseConfig } from "@archetype/next-config";

// "standalone" zone module - owns the root of its own domain, no basePath.
// cacheComponents/partialPrefetching are INTENTIONALLY left disabled - conflicts with
// Redux Toolkit's dev middleware (see root CLAUDE.md rule 7).
const nextConfig: NextConfig = withBaseConfig({
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
});

export default nextConfig;
`;
}

function envTsTemplate(): string {
  return `import { createArchetypeEnv, baseClientEnvSchema } from "@archetype/env-schema";

export const env = createArchetypeEnv({
  ...baseClientEnvSchema,
});
`;
}

function globalsCssTemplate(): string {
  return `@import "tailwindcss";
@import "@archetype/tailwind-config/theme.css";
@source "../../../packages/shared/**/*.{ts,tsx}";

body {
  background: var(--color-ag-paper);
  color: var(--color-ag-grey-700);
  font-family: var(--font-sans);
}
`;
}

function providersTemplate(): string {
  return `"use client";

import { StoreProvider } from "@archetype/core";

// No extraReducers yet - this module has no state of its own. When it gets its first
// real Redux slice, import the reducer HERE (never in layout.tsx - see root
// CLAUDE.md rule 4) and pass it as extraReducers={{ <key>: <reducer> }}.
export function Providers({ children }: { children: React.ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
`;
}

/**
 * `next/font/google` (part of `next` itself, no new dependency) - self-hosts the real
 * Roboto/Archivo brand fonts at build time. Without this, `theme.css`'s
 * `--font-sans`/`--font-heading` only ever declare the font NAME as a plain CSS
 * font-stack - every page silently falls back to Arial/system sans the whole time,
 * confirmed empirically (`document.fonts.size === 0` in a real browser) before this
 * fix existed - see audit-dependency-build-2026-11-27.md. Not centralized into
 * packages/shared - that package is deliberately kept Next.js-free for its Storybook
 * build, and the generated font files aren't actually shared across Multi-Zones apps
 * regardless of where the TS call site lives, so there is no real DRY benefit to
 * extracting it, only a Next.js-dependency leak to avoid.
 */
function fontsTemplate(): string {
  return `import { Roboto, Archivo } from "next/font/google";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
});
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-heading",
  display: "swap",
});

export const fontVariables = \`\${roboto.variable} \${archivo.variable}\`;
`;
}

function layoutTemplate(name: string, pascalName: string): string {
  return `import type { Metadata } from "next";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pascalName} | Archetype Group",
  description: "Module ${name}",
  // Internal, behind-auth dashboard - never meant to be search-indexed. Defense-in-depth
  // (public/robots.txt already disallows everything) - see
  // audit-seo-web-standards-2026-11-27.md.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={\`h-full antialiased \${fontVariables}\`}>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
`;
}

function pageTemplate(pascalName: string): string {
  return `export default function Page() {
  return (
    <main className="flex flex-1 flex-col gap-6 p-16">
      <h1 className="font-heading text-ag-teal-700 text-3xl font-semibold">${pascalName}</h1>
      <p>Build the real UI for this module here.</p>
    </main>
  );
}
`;
}

function notFoundTemplate(): string {
  return `import { ErrorFallback } from "@archetype/shared";

// Next.js App Router's not-found convention (app/not-found.tsx) - without this file, a
// bad URL falls through to Next.js's own unbranded default 404 page instead of this
// app's shared error UI. No reset prop passed - a missing route has nothing to retry.
export default function NotFound() {
  return <ErrorFallback title="Khong tim thay trang nay" />;
}
`;
}

function robotsTxtTemplate(): string {
  return `User-agent: *
Disallow: /
`;
}

function healthRouteTemplate(): string {
  return `// Health check for Docker Swarm - ONLY reports liveness, does NOT call any
// database/API (see trien-khai-docker-swarm-cho-fe.md section 3 - liveness should not
// depend on other systems).
//
// \`version\` is read from a RUNTIME env var, set by whichever pipeline builds the real
// Docker image (outside this repo - see Shared/009, repo archetype-intranet-new) -
// defaults to "unknown" until that pipeline sets RELEASE_SHA.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
`;
}

function vitestConfigTemplate(): string {
  return `import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules", ".next", "e2e"],
    // This module has no tests yet right after scaffolding - Vitest fails by default
    // with zero test files ("No test files found"), which would break the whole
    // monorepo's "turbo run test" the moment this module exists. Remove this once the
    // first real test is added (it's harmless to leave, but a module with real tests
    // doesn't need it).
    passWithNoTests: true,
    // Vitest does NOT automatically read .env.local like the Next.js runtime does.
    env: {
      NEXT_PUBLIC_API_BASE_URL: "http://localhost:3000",
    },
  },
});
`;
}

function vitestSetupTemplate(): string {
  return `import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// React Testing Library's auto-cleanup only self-registers when it detects test
// globals (test.globals: true in vitest.config.ts, which this repo does NOT set) -
// without this, the DOM from one test leaks into the next test in the SAME file,
// causing "multiple elements found" errors that only show up once a file has more
// than 1 test.
afterEach(() => {
  cleanup();
});
`;
}

function playwrightConfigTemplate(port: number): string {
  return `import { defineConfig, devices } from "@playwright/test";

// A real PORT env var overrides this default (e.g. if ${port} is already taken by
// something else on this machine) - same reasoning as this app's own package.json
// "dev" script (see scripts/dev-with-port.ts's doc comment). No wrapper script needed
// here unlike that case - this file is real TypeScript, so the fallback is a plain JS
// expression, not something requiring shell-specific syntax.
const PORT = process.env.PORT ? Number(process.env.PORT) : ${port};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: \`http://localhost:\${PORT}\`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: \`pnpm exec next dev -p \${PORT}\`,
    url: \`http://localhost:\${PORT}\`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
`;
}

function gitignoreTemplate(): string {
  return `# dependencies
/node_modules

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
.pnpm-debug.log*

# env files (can opt-in for committing if needed)
.env*
!.env.example

# typescript
*.tsbuildinfo
next-env.d.ts
`;
}

function readmeTemplate(name: string, pascalName: string, zone: string): string {
  return `# ${name}

Scaffolded by \`scripts/create-module.ts\` - replace this file's content once the module
has a real purpose.

Routed as \`zone: "${zone}"\` in \`modules.config.ts\`.

## Commands

\`\`\`bash
pnpm --filter @archetype/${name} run dev
pnpm --filter @archetype/${name} run build
pnpm --filter @archetype/${name} run test
pnpm --filter @archetype/${name} run e2e        # add a spec under e2e/ first - an empty
                                                  # e2e/ directory is skipped by CI
pnpm --filter @archetype/${name} run type-check
pnpm --filter @archetype/${name} run lint
\`\`\`

## What's covered by tests, and what isn't yet

Nothing yet - \`modules/${name}/\` is empty. Add the module's real logic under
\`modules/${name}/{domain,store,components,types,mocks,messages}/\`, following
\`apps/it-ticket/modules/it-ticket/\` as the reference structure (see its README and
\`packages/core/CLAUDE.md\` for the Open/Closed contract this relies on). ${pascalName}'s
own README should list what's tested and what deliberately isn't, the same way
it-ticket's README does.
`;
}

/**
 * Documents a real structural gap this scaffold otherwise leaves silent: the 6
 * subdirectory READMEs below never mention featureFlags.ts, but apps/it-ticket's real
 * one (the reference implementation every module is told to copy) has it sitting at
 * modules/it-ticket/featureFlags.ts - the MODULE ROOT, not inside domain/store/
 * components/types/mocks/messages. Without this file, a team scaffolding their first
 * flagged feature has nothing telling them where it goes and could easily nest it
 * inside one of the 6 subdirs instead (see
 * engineering-standards-audit-2026-11-26.md, finding ES-? "scaffold vs reality drift").
 */
function moduleRootReadme(name: string): string {
  return `# modules/${name}/

This module's own logic - mirrors \`apps/it-ticket/modules/it-ticket/\` (the reference
implementation every later module copies the structure of). See each subdirectory's own
README.md for what belongs there.

\`featureFlags.ts\`, if/when this module needs a feature flag, goes directly HERE, at the
module root - NOT inside any of the subdirectories below. See
\`apps/it-ticket/modules/it-ticket/featureFlags.ts\` for the reference implementation, and
root \`feature-flags.config.ts\` for why: add it together with its first real flag
consumer, not ahead of time - an unused flag is the same dead-code pattern already
removed once from this repo (see \`ticketSlice.statusFilter\`'s history).
`;
}

function moduleDirReadme(dir: string): string {
  const notes: Record<string, string> = {
    domain:
      "Pure business logic only - no React, no Next.js imports (enforced by ESLint boundaries.js). Testable with plain Vitest, no rendering needed.",
    store:
      "Redux slice(s) and RTK Query endpoints for this module (injectEndpoints into @archetype/core's baseApi - never createApi() directly). Wire a new slice's reducer into app/providers.tsx, never into packages/core. When you add your FIRST slice here, also add a hooks.ts exporting useAppSelector/useAppDispatch typed against this app's real RootState (@archetype/core's InferRootState<TExtra> + react-redux's useSelector.withTypes<T>()/useDispatch.withTypes<T>()) - see apps/it-ticket/modules/it-ticket/store/hooks.ts for the reference implementation. Not scaffolded here (no file needed) because there is no reducer yet to type it against - this note is the template.",
    components: "React components for this module's UI.",
    types: "Shared TypeScript types for this module's domain data.",
    mocks: "MSW request handlers for this module's component tests.",
    messages:
      "This module's UI text, wrapped with @archetype/i18n's createMessages() (see apps/it-ticket/modules/it-ticket/messages/vi.ts for the reference pattern) - add a vi.ts file here together with the component that first uses it, not ahead of time.",
  };
  return `# ${dir}/

${notes[dir] ?? ""}
`;
}

async function main() {
  const { name, zone, domain } = parseArgs();
  const pascalName = pascalCase(name);
  const port = nextDevPort(zone);
  const appDir = join(ROOT, "apps", name);

  console.log(`Scaffolding apps/${name} (zone: ${zone}${domain ? `, domain: ${domain}` : ""})...`);

  await write(join(appDir, "package.json"), packageJsonTemplate(name, zone, port));
  await write(join(appDir, "tsconfig.json"), tsconfigTemplate());
  await write(join(appDir, "eslint.config.mjs"), eslintConfigTemplate());
  await write(join(appDir, "next.config.ts"), nextConfigTemplate(zone));
  await write(join(appDir, "env.ts"), envTsTemplate());
  await write(join(appDir, "vitest.config.ts"), vitestConfigTemplate());
  await write(join(appDir, "vitest.setup.ts"), vitestSetupTemplate());
  await write(join(appDir, "playwright.config.ts"), playwrightConfigTemplate(port));
  await write(join(appDir, ".gitignore"), gitignoreTemplate());
  await write(join(appDir, "README.md"), readmeTemplate(name, pascalName, zone));

  await write(join(appDir, "app/layout.tsx"), layoutTemplate(name, pascalName));
  await write(join(appDir, "app/fonts.ts"), fontsTemplate());
  await write(join(appDir, "app/page.tsx"), pageTemplate(pascalName));
  await write(join(appDir, "app/not-found.tsx"), notFoundTemplate());
  await write(join(appDir, "app/globals.css"), globalsCssTemplate());
  await write(join(appDir, "app/providers.tsx"), providersTemplate());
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

  console.log(`\nDone. Next steps (not automated - review before running):`);
  console.log(`  1. Check the modules.config.ts diff is correct`);
  console.log(`  2. pnpm install`);
  console.log(`  3. pnpm run generate-infra`);
  console.log(`  4. pnpm --filter @archetype/${name} run build   # should pass immediately`);
}

main();
