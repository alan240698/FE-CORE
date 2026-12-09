// z.string().datetime() rejects the "+00:00" offset the backend sends; API dates use
// @archetype/core's InstantSchema / CalendarDateSchema - one definition for the app.
// Selectors only - combined into one block in restricted-syntax.js.
/** @type {Array<{selector: string, message: string}>} */
module.exports = [
  {
    selector:
      "CallExpression[callee.property.name='datetime'][callee.object.type='CallExpression'][callee.object.callee.property.name='string']",
    message:
      "Use InstantSchema (a moment in time) or CalendarDateSchema (a day, 'YYYY-MM-DD') from " +
      "@archetype/core for date fields instead of z.string().datetime().",
  },
];
