// Shared rules: every app spreads this together with eslint-config-next; packages spread
// it after @eslint/js + typescript-eslint.
module.exports = [
  ...require("./boundaries"),
  ...require("./restricted-syntax"),
  ...require("./datetime"),
  ...require("./code-quality"),
  ...require("./typescript-style"),
  ...require("./type-aware"),
  ...require("./react-hooks"),
];
