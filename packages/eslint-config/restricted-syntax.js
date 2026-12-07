// ONE `no-restricted-syntax` block for every syntax ban in this config.
//
// Why one block: in ESLint flat config, two blocks that set the same rule for the same
// files do NOT merge - the later block's options silently REPLACE the earlier ones.
// Before this file existed, no-hardcoded-paths.js and no-hardcoded-env-fallback.js
// were 2 separate blocks, so only the env-fallback selector was ever active and the
// <a href="/..."> / <img src="/..."> bans were dead (verified with
// `eslint --print-config`, 2026-12-07). Add a new syntax ban by adding its selectors
// to the list below - never as another `no-restricted-syntax` block.

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...require("./no-hardcoded-paths"),
        ...require("./no-hardcoded-env-fallback"),
      ],
    },
  },
];
