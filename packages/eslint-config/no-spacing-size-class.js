// theme.css defines spacing tokens named xs..2xl, and Tailwind v4 resolves width/height
// utilities from them first: `max-w-lg` is 1.5rem, not the 32rem container size, and
// silently collapses the element (.claude/rules/components-and-hooks.md #14).
// Selectors only - combined into one block in restricted-syntax.js.
const SIZE_CLASS = "/(^|[\\s:!])(max-w|min-w|max-h|min-h|w|h|size)-(xs|sm|md|lg|xl|2xl)($|\\s)/";
const MESSAGE =
  "w-/h-/size-/max-w-/min-w- with xs..2xl resolve to the theme's spacing tokens (max-w-lg = " +
  "1.5rem). Use the numeric scale (max-w-128) or an explicit value (max-w-[32rem]) - see " +
  ".claude/rules/components-and-hooks.md #14.";

/** @type {Array<{selector: string, message: string, allowInTests?: boolean}>} */
module.exports = [
  { selector: `Literal[value=${SIZE_CLASS}]`, message: MESSAGE },
  { selector: `TemplateElement[value.raw=${SIZE_CLASS}]`, message: MESSAGE },
];
