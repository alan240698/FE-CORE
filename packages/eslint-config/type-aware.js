// Rules that need type information. `projectService` finds each file's tsconfig, and
// `tsconfigRootDir: process.cwd()` is the consuming package (every package lints from
// its own directory via its `lint` script).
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
      // `||` also drops 0/""/false; `??` only null/undefined.
      "@typescript-eslint/prefer-nullish-coalescing": "error",
      "@typescript-eslint/prefer-optional-chain": "error",
      // A switch over a union must handle every member (or have a default).
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // A dropped Promise fails silently.
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      // setTimeout("code")/new Function-style string evaluation (injection sink).
      "@typescript-eslint/no-implied-eval": "error",
    },
  },
];
