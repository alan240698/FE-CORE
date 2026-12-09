/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment:
        "Circular dependency found - this is the kind of issue eslint-plugin-boundaries " +
        "(our ESLint architecture rules) cannot catch, since it only checks folder-level " +
        "import direction, not cycles across the full resolved module graph.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    // Dependency direction (apps -> packages, never back; layers never sideways). ESLint
    // only blocks deep imports; these check the resolved graph.
    {
      name: "packages-not-to-apps",
      comment: "A package must never depend on an app - apps depend on packages.",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/|^@archetype/(shell|it-ticket)" },
    },
    {
      name: "no-app-to-other-app",
      comment: "Zones are deployed separately - share code through a package instead.",
      severity: "error",
      from: { path: "^apps/([^/]+)/" },
      to: { path: "^apps/", pathNot: "^apps/$1/" },
    },
    {
      name: "shared-ui-not-core",
      comment:
        "@archetype/shared is UI only (Next.js-free, Storybook-safe) - it must not pull in " +
        "@archetype/core (store, session, API). Pass data in through props instead.",
      severity: "error",
      from: { path: "^packages/shared/" },
      // Both forms: resolved (a declared dependency) and unresolved (an undeclared one).
      to: { path: "^packages/core/|^@archetype/core" },
    },
    {
      name: "core-not-shared-ui",
      comment: "@archetype/core has no UI - render with @archetype/shared in the app.",
      severity: "error",
      from: { path: "^packages/core/" },
      to: { path: "^packages/shared/|^@archetype/shared" },
    },
    {
      name: "i18n-is-a-leaf",
      comment: "@archetype/i18n sits below core and shared - it imports neither.",
      severity: "error",
      from: { path: "^packages/i18n/" },
      to: { path: "^packages/(core|shared)/|^@archetype/(core|shared)" },
    },
  ],
  options: {
    // Relies on Node/pnpm module resolution (workspace symlinks), not a custom
    // tsConfig path-mapping setup - each package already resolves "@archetype/*"
    // via its own node_modules symlink, same as at runtime.
    doNotFollow: { path: "node_modules" },
    exclude: {
      // ".next/" matters here, not just cosmetically - without it, whether this scan
      // happens to run before or after a build changes the reported module count by
      // 3-4x (confirmed for real: 93 modules with no .next/ present vs 347 right after
      // a build, same source, same config) since Next.js's generated .next/types/*.ts
      // declaration files sit inside apps/<app>/ and get swept up as "source" otherwise.
      path: "(\\.test\\.|\\.stories\\.|\\.storybook/|e2e/|storybook-static/|\\.next/)",
    },
    tsPreCompilationDeps: true,
  },
};
