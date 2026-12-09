// A hand-written <a href="/..."> or <img src="/..."> doesn't get the basePath; <Link>,
// <Image> and router APIs do (.claude/rules/architecture.md #7).
// Selectors only - combined into one block in restricted-syntax.js.
/** @type {Array<{selector: string, message: string}>} */
module.exports = [
  {
    selector:
      "JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='href'] > Literal[value=/^\\//]",
    message:
      'Use <Link href=...> (next/link) instead of a hand-written <a href="/...">; basePath is not applied to it automatically.',
  },
  {
    selector:
      "JSXOpeningElement[name.name='img'] > JSXAttribute[name.name='src'] > Literal[value=/^\\//]",
    message:
      'Use <Image src=...> (next/image) instead of a hand-written <img src="/...">; basePath is not applied to it automatically.',
  },
];
