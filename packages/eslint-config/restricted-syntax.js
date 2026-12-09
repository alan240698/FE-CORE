// ONE `no-restricted-syntax` block per file group for every syntax ban: flat config
// doesn't merge two blocks setting the same rule (the later one silently replaces the
// earlier). Add a ban by adding its selectors to a selector file, never as another block.

const SELECTORS = [
  ...require("./no-hardcoded-paths"),
  ...require("./no-hardcoded-env-fallback"),
  ...require("./no-unsafe-html"),
  ...require("./no-raw-date-schema"),
  ...require("./no-spacing-size-class"),
];

// ESLint accepts only { selector, message } - drop the local `allowInTests` flag.
const toOption = ({ selector, message }) => ({ selector, message });

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...SELECTORS.map(toOption)] },
  },
  {
    // Test files re-list every ban except the ones marked `allowInTests`.
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...SELECTORS.filter((item) => !item.allowInTests).map(toOption),
      ],
    },
  },
];
