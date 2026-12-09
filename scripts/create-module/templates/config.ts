// Templates for this scaffold's CONFIG files: package.json, tsconfig.json,
// eslint.config.mjs, next.config.ts, env.ts, vitest.config.ts/vitest.setup.ts,
// playwright.config.ts, .gitignore. See ../../create-module.ts's own doc comment for
// the scaffold's overall design, and ./app-source.ts / ./docs.ts for the other 2
// template categories.

export function packageJsonTemplate(params: {
  name: string;
  port: number;
  deps: Record<string, string>;
  devDeps: Record<string, string>;
}): string {
  const { name, port, deps, devDeps } = params;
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
        lint: "eslint --max-warnings=0",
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

export function tsconfigTemplate(): string {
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

export function eslintConfigTemplate(): string {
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

export function nextConfigTemplate(zone: "internal" | "standalone"): string {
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

export function envTsTemplate(): string {
  return `import { baseClientEnvSchema, createArchetypeEnv } from "@archetype/env-schema";

// Every NEXT_PUBLIC_* read must be written out literally - see createArchetypeEnv().
export const env = createArchetypeEnv(baseClientEnvSchema, {
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
});
`;
}

export function vitestConfigTemplate(): string {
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

export function vitestSetupTemplate(): string {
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

/**
 * `readyPath` = the URL Playwright polls to know the dev server is up: the module's
 * basePath for an internal module (its root "/" 404s, and Playwright only treats
 * 2xx/3xx/400-403 as "ready", so it would wait out the whole timeout), "" for a
 * standalone one (no basePath).
 */
export function playwrightConfigTemplate(port: number, readyPath: string): string {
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
    url: \`http://localhost:\${PORT}${readyPath}\`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
`;
}

export function gitignoreTemplate(): string {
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
