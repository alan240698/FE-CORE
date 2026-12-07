// Enforce architectural boundaries with tooling, not self-discipline.
// Implemented with core ESLint "no-restricted-imports" (no extra plugin needed) -
// simpler than eslint-plugin-boundaries but enough for the 2 boundaries that matter
// most in this project (see best-practice-structure.md + nguyen-tac-code-fe-va-tai-lieu-cho-ai.md
// section 2.6):
//
// 1) modules/<module>/domain/** (pure business logic) must NOT import React/Next.js.
// 2) Nobody may import deep into an @archetype/* package internals - only through its
//    public surface (index.ts).
//
// IMPORTANT NOTE: in ESLint flat config, if 2 config objects both set the same rule
// for the same file, the LATER one COMPLETELY OVERWRITES (does not merge arrays) the
// earlier one for that rule - so domain/ uses a SINGLE combined block for both pattern
// groups, instead of two separate "no-restricted-imports" blocks both applying to the
// same file.

const noDeepImportArchetype = {
  // "!@archetype/core/server" is a deliberate exception, not an internal file leak -
  // it's @archetype/core's SECOND public surface, required because its one serverFetch()
  // export needs next/headers, which cannot be reachable from index.ts's import graph
  // (that one IS imported by Client Components) - see packages/core/server.ts's doc
  // comment for the real build error this works around.
  group: ["@archetype/*/*", "!@archetype/core/server"],
  message:
    "Only import from a package's public surface (e.g. '@archetype/core', not '@archetype/core/auth/authSlice').",
};

// Date libraries - every module formats dates through @archetype/core's datetime
// module on native Intl (0 KB; moment alone is ~75 KB gzipped), so the whole app shows
// dates one way. Lives here, not in datetime.js, because it is the same rule
// (no-restricted-imports) - see the IMPORTANT NOTE above.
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
  // Applies to EVERY .ts/.tsx file - only 1 boundary: no deep import into @archetype/*
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [noDeepImportArchetype, noDateLibraries] }],
    },
  },
  // domain/ specifically - adds the "no React/Next" boundary into the SAME rule,
  // not a separate block.
  {
    files: ["**/modules/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message:
                "domain/ is pure business logic and must not import React - see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.6.",
            },
          ],
          patterns: [
            noDeepImportArchetype,
            noDateLibraries,
            {
              group: ["next", "next/*", "react-dom", "react-dom/*"],
              message:
                "domain/ is pure business logic and must not import Next.js/React-DOM - see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.6.",
            },
          ],
        },
      ],
    },
  },
];
