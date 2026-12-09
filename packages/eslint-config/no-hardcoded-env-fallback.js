// No literal fallback on a NEXT_PUBLIC_* read (`process.env.NEXT_PUBLIC_X ?? "literal"`):
// a second copy of a value that environments.config.ts / feature-flags.config.ts
// already owns drifts silently. Import the real constant instead. A read with no
// fallback at all (fail fast) is fine.
// Selectors only - combined into one block in restricted-syntax.js.
/** @type {Array<{selector: string, message: string}>} */
module.exports = [
  {
    selector:
      "LogicalExpression[operator=/^(\\|\\||\\?\\?)$/][left.type='MemberExpression'][left.object.type='MemberExpression'][left.object.object.name='process'][left.object.property.name='env'][left.property.name=/^NEXT_PUBLIC_/][right.type='Literal']",
    message:
      "Don't hardcode a fallback literal for a NEXT_PUBLIC_* env var - import the real " +
      "default from environments.config.ts or feature-flags.config.ts (or wherever it is " +
      "defined). See apps/it-ticket/modules/it-ticket/featureFlags.ts.",
  },
];
