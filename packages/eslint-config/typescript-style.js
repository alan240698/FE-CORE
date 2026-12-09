// `import type` for type-only imports (no dead runtime import) and one import order:
// packages (incl. @archetype/*) before "@/..." aliases before relative imports.
// eslint-plugin-import is this package's own dependency, because packages/shared and
// packages/test-utils don't use eslint-config-next, which would otherwise provide it.
const importPlugin = require("eslint-plugin-import");

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { import: importPlugin },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", ["parent", "sibling", "index"]],
          "newlines-between": "never",
        },
      ],
    },
  },
];
