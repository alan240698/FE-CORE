// Type-aware TypeScript rules - these need real type information (not just syntax),
// so they can catch things syntax-only rules can't:
//   - prefer-nullish-coalescing: flags `x || default` where `??` is actually correct -
//     `||` falls back on ANY falsy value (0, "", false), `??` only on null/undefined.
//     Using `||` on a field that's legitimately 0/""/false silently discards a real
//     value - a real bug class, not a style preference.
//   - prefer-optional-chain: flags `a && a.b && a.b.c` chains that should be `a?.b?.c`.
//
// `projectService: true` (not the older `project: "./tsconfig.json"`) - lets
// typescript-eslint find the right tsconfig for whatever file it's linting without a
// hardcoded path, which matters here because this file is spread into multiple
// packages/apps from a single shared config (hardcoding a path here would resolve
// relative to packages/eslint-config, not the consuming package).
// `tsconfigRootDir: process.cwd()` - ESLint always runs from the consuming package's own
// directory in this repo (`eslint .`/`eslint --max-warnings=0` via each package's own
// `lint` script), so this correctly points at that package's own tsconfig.json, not
// packages/eslint-config's.
/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: process.cwd(),
      },
    },
    rules: {
      "@typescript-eslint/prefer-nullish-coalescing": "error",
      "@typescript-eslint/prefer-optional-chain": "error",
      // 0 switch statements exist anywhere in this repo today (confirmed by grep) -
      // this rule has 0 effect on current code, it's a forward-looking safety net: if
      // a switch over a union type (e.g. TicketStatus) is ever added, this requires
      // every member to be handled (or an explicit default), the same guarantee
      // Record<UnionType, X> lookups already get for free elsewhere in this repo
      // (see domain/ticketRules.ts's SLA_HOURS_BY_PRIORITY/ALLOWED_TRANSITIONS).
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // no-floating-promises/no-misused-promises: catch an un-awaited (or
      // await-missing) Promise passed where sync code is expected - a real bug class
      // for a codebase built on RTK Query/serverFetch (an unhandled rejection from a
      // dropped Promise fails silently, no error surfaces anywhere). Added
      // 2026-11-30 alongside the other 2 rules above since projectService was already
      // wired up here - see audit-code-standardization-2026-11-30.md finding ESL-2,
      // repo archetype-intranet-new, for the real violations found/fixed when this
      // was turned on (or confirmation that 0 existed).
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
];
