import js from "@eslint/js";
import archetypeRules from "@archetype/eslint-config";

export default [
  js.configs.recommended,
  ...archetypeRules,
  {
    // index.js is CommonJS; this .mjs file and the tests are ESM.
    files: ["**/*.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        module: "writable",
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
        URL: "readonly",
      },
    },
  },
  {
    ignores: ["node_modules/**"],
  },
];
