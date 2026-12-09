// eslint-plugin-react-hooks as this package's own dependency (same reason as
// eslint-plugin-import in typescript-style.js). Not the full React Compiler set: its
// `purity`/`set-state-in-effect` rules flag two deliberate patterns in packages/shared
// (useThrottle, useBreakpoint); revisit with a rewrite of those hooks.
const reactHooks = require("eslint-plugin-react-hooks");

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      // A component defined inside another component's render remounts every render.
      "react-hooks/static-components": "error",
      // A useMemo that returns nothing (used for a side effect).
      "react-hooks/use-memo": "error",
      "react-hooks/preserve-manual-memoization": "error",
    },
  },
];
