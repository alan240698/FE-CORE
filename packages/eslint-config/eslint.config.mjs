import js from "@eslint/js";

// Can't spread its own index.js (self-dependency): these are plain CommonJS rule files,
// so @eslint/js recommended + the baseline rules from code-quality.js are enough.
export default [
  js.configs.recommended,
  {
    // The CommonJS rule files only; this .mjs file is ESM.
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
      "no-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
    },
  },
  {
    ignores: ["node_modules/**"],
  },
];
