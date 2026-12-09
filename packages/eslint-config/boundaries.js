// Architectural boundaries via core `no-restricted-imports` (no plugin needed):
// 1) modules/<module>/domain/** is pure business logic - no React/Next.js;
// 2) @archetype/* packages are imported only through their public entry points
//    (also enforced at resolution time by each package.json's "exports").
// Flat config doesn't merge two blocks setting the same rule (the later one wins), so
// domain/ repeats every pattern in ONE block.

const ARCHITECTURE_RULES = ".claude/rules/architecture.md";

const noDeepImportArchetype = {
  // @archetype/core/server and /proxy are core's other public entry points.
  group: ["@archetype/*/*", "!@archetype/core/server", "!@archetype/core/proxy"],
  message:
    "Only import from a package's public surface (e.g. '@archetype/core', not '@archetype/core/auth/authSlice').",
};

// Dates go through @archetype/core's datetime module (native Intl, 0 KB).
const noDateLibraries = {
  group: [
    "moment",
    "moment/*",
    "moment-timezone",
    "dayjs",
    "dayjs/*",
    "luxon",
    "date-fns",
    "date-fns/*",
    "date-fns-tz",
    "@date-fns/*",
  ],
  message:
    "Don't add a date library - use @archetype/core's datetime module (native Intl). See " +
    '.claude/rules/general.md "Dates and time zones".',
};

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [noDeepImportArchetype, noDateLibraries] }],
    },
  },
  {
    files: ["**/modules/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message: `domain/ is pure business logic and must not import React - see ${ARCHITECTURE_RULES} #1.`,
            },
          ],
          patterns: [
            noDeepImportArchetype,
            noDateLibraries,
            {
              group: ["next", "next/*", "react-dom", "react-dom/*"],
              message: `domain/ is pure business logic and must not import Next.js/React-DOM - see ${ARCHITECTURE_RULES} #1.`,
            },
          ],
        },
      ],
    },
  },
];
