// React's escape hatch for raw HTML is an XSS sink (.claude/rules/api-and-security.md
// #11). A genuine need gets a sanitizer and a reviewed eslint-disable with the reason.
// Selectors only - combined into one block in restricted-syntax.js.
/** @type {Array<{selector: string, message: string, allowInTests?: boolean}>} */
module.exports = [
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message:
      "No dangerouslySetInnerHTML: render text, or sanitize (e.g. DOMPurify) and document the " +
      "reason in an eslint-disable comment - see .claude/rules/api-and-security.md #11.",
  },
  {
    // Tests may build DOM fixtures this way.
    allowInTests: true,
    selector:
      "AssignmentExpression[left.type='MemberExpression'][left.property.name=/^(innerHTML|outerHTML)$/]",
    message: "Don't assign innerHTML/outerHTML (XSS sink) - render with React instead.",
  },
];
