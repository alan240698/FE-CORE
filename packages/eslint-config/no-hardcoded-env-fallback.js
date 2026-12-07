// Forbid a string-literal fallback on a NEXT_PUBLIC_* env read (`process.env.NEXT_PUBLIC_X
// ?? "literal"` / `|| "literal"`).
//
// Reason: this is the exact shape of 2 real bugs found during a hardcode/SSOT audit
// (2026-11-30, see audit-devops-deployment-2026-11-30.md, repo archetype-intranet-new,
// findings CFG-1 and the feature-flag-default fix in the same pass) - a 2nd, independent
// hardcoded copy of a value that already has a real source of truth
// (environments.config.ts / feature-flags.config.ts), kept "in sync" only by a doc
// comment, which enforces nothing. Both were fixed by importing the real default/value
// instead of retyping it.
//
// This rule does NOT forbid a fallback - only a LITERAL one. The fix is always the same
// shape: import the constant from wherever it's really defined
// (environments.config.ts/feature-flags.config.ts at the repo root, or any other module
// that already owns this value) and reference that identifier instead of typing the
// value again.
//
// `process.env.NEXT_PUBLIC_X` with NO fallback at all (fail-fast, like
// packages/core/api-client/apiBaseUrl.ts) is unaffected by this rule - that pattern is
// correct for a value that must always be present, and this rule only cares about
// literal fallbacks, not the presence/absence of one.

// Selectors only, not a config block: combined with the other `no-restricted-syntax`
// selectors into ONE block in restricted-syntax.js (flat config does not merge two
// blocks that set the same rule - the later one silently replaces the earlier).
/** @type {Array<{selector: string, message: string}>} */
module.exports = [
  {
    selector:
      "LogicalExpression[operator=/^(\\|\\||\\?\\?)$/][left.type='MemberExpression'][left.object.type='MemberExpression'][left.object.object.name='process'][left.object.property.name='env'][left.property.name=/^NEXT_PUBLIC_/][right.type='Literal']",
    message:
      "Don't hardcode a fallback literal for a NEXT_PUBLIC_* env var - import the " +
      "real default/value from environments.config.ts or feature-flags.config.ts " +
      "(or wherever it's actually defined) instead of retyping it. A 2nd literal " +
      "copy can silently drift from the real source of truth - see " +
      "apps/it-ticket/modules/it-ticket/featureFlags.ts for the reference fix.",
  },
];
