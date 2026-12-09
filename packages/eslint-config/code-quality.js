// Baseline JavaScript correctness and security rules for every JS/TS file. Neither
// `@eslint/js` recommended nor eslint-config-next turns these on.
/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    rules: {
      eqeqeq: "error",
      "no-debugger": "error",
      "no-constant-condition": "error",
      // console.error/warn are intentional diagnostics; console.log is a leftover.
      "no-console": ["error", { allow: ["warn", "error"] }],
      // Code from strings is an injection sink (OWASP).
      "no-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
    },
  },
  {
    // Security tests feed hostile URLs ("javascript:...") on purpose.
    files: ["**/*.test.{js,mjs,ts,tsx}"],
    rules: { "no-script-url": "off" },
  },
];
