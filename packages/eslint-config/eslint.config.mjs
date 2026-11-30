import js from "@eslint/js";

// This package CANNOT spread its own `index.js` export (archetypeRules) - that would
// be a circular self-dependency. A standalone, minimal config instead: these are
// plain CommonJS `.js` files (rule definitions, no TypeScript, no JSX), so only
// `@eslint/js`'s base recommended rules + Node's CommonJS globals are needed, not the
// full `@archetype/eslint-config` stack this package itself produces.
export default [
  js.configs.recommended,
  {
    // Only the CommonJS `.js` rule files - NOT this config file itself, which is
    // `.mjs`/ESM (confirmed by a real parse error before scoping this the same way in
    // packages/next-config/eslint.config.mjs).
    files: ["**/*.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        module: "writable",
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
      },
    },
    rules: {
      eqeqeq: "error",
      "no-debugger": "error",
      "no-constant-condition": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    ignores: ["node_modules/**"],
  },
];
