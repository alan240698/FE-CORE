// Registers eslint-plugin-react-hooks directly as this package's own dependency
// (same reason as eslint-plugin-import above - packages/shared and
// packages/test-utils don't spread eslint-config-next, which is the only other place
// this plugin would otherwise come from).
//
// Deliberately NOT the plugin's full `recommended` set (eslint-plugin-react-hooks@7 -
// the "React Compiler" rule family). Tested the full set against this real codebase
// first: 2 of its stricter compiler-readiness rules (`purity`, `set-state-in-effect`)
// flagged packages/shared/hooks/useThrottle.ts and useBreakpoint.ts - both real,
// defensible patterns (a mutable Date.now() ref, syncing window.matchMedia into state)
// that would need a genuine rewrite (e.g. useSyncExternalStore) to satisfy, which is
// out of scope for this change. Scoped to the 5 rules that are either uncontroversial
// baseline correctness (rules-of-hooks/exhaustive-deps - oddly not enabled anywhere in
// this repo before now, confirmed by grep) or directly answer a real question asked
// about this repo's code-quality rules (static-components/use-memo/
// preserve-manual-memoization - see docs/HANDBOOK.md's object-lookup-pattern section
// for the full reasoning). Revisit the rest only together with an actual decision to
// rewrite the 2 flagged hooks, not as a side effect of this change.
const reactHooks = require("eslint-plugin-react-hooks");

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      // Catches exactly the mistake this repo's object-lookup-pattern guidance warns
      // against: a component defined (or chosen via inline conditional component
      // creation) inside another component's render body instead of at module scope -
      // see docs/HANDBOOK.md's "Organizing conditional rendering/actions" section.
      "react-hooks/static-components": "error",
      // Only flags a useMemo that doesn't return a value (used for a side effect) -
      // not "should you use useMemo here", a different, narrower correctness check.
      "react-hooks/use-memo": "error",
      // Only matters for useMemo/useCallback/React.memo that already exist - 0 of
      // those exist anywhere in this repo today, so this is a pure forward-looking
      // safety net (catches an incomplete dependency array the day the first real one
      // is added) with 0 effect on current code.
      "react-hooks/preserve-manual-memoization": "error",
    },
  },
];
