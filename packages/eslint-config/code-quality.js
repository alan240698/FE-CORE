// Baseline JavaScript correctness rules - confirmed MISSING from every existing
// config in this repo (verified with a real `eslint --print-config` run during the
// 2026-11-30 code-standardization audit, archetype-intranet-new repo's
// audit-code-standardization-2026-11-30.md, finding ESL-1): `@eslint/js`'s
// `recommended` preset (used by packages/shared, packages/test-utils) includes
// `no-debugger`/`no-constant-condition` but NOT `eqeqeq`/`no-console`, and
// `eslint-config-next` (used by every app) doesn't set any of these 4 either - so
// neither existing base actually covered the full set, in either universe this file
// gets spread into.
//
// Scoped to every JS/TS file (not just `.{ts,tsx}` like typescript-style.js) - these
// are plain JavaScript-level rules, equally relevant to the hand-written `.js`
// CommonJS files in this repo (packages/next-config/index.js, the *.generated.js
// files, this very config package).
/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{js,mjs,ts,tsx}"],
    rules: {
      eqeqeq: "error",
      "no-debugger": "error",
      "no-constant-condition": "error",
      // console.error/warn are real, intentional diagnostics already used in
      // production code (e.g. packages/core/api-client/serverFetch.ts/
      // parseApiResponse.ts log the real reason before rethrowing/falling back) -
      // only console.log (almost always a leftover debugging statement) is blocked.
      // Confirmed 0 existing console.log call anywhere in a linted package/app
      // (only in scripts/*.ts, which isn't part of any package's lint scope) - this
      // has 0 effect on current code, it's a forward-looking safety net.
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
];
