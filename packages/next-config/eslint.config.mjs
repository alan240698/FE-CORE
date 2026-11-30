import js from "@eslint/js";
import archetypeRules from "@archetype/eslint-config";

export default [
  js.configs.recommended,
  ...archetypeRules,
  {
    // Only the CommonJS `.js` files (index.js) - NOT this config file itself, which is
    // `.mjs`/ESM (confirmed by a real parse error before scoping this: "'import' and
    // 'export' may appear only with 'sourceType: module'").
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
  },
  {
    ignores: ["node_modules/**"],
  },
];
