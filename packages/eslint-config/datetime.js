// Every module shows dates the same way: through @archetype/core's datetime module
// (packages/core/datetime - useDateFormatter(), <FormattedInstant/>, InstantSchema...),
// never by calling the raw APIs itself. Each banned API below is a real way to show
// the wrong time: it formats in the zone of whatever machine runs it (the server's on
// SSR, not the viewer's - also a hydration mismatch), picks its own format instead of
// the shared presets, or reads an ambiguous string the wrong way. See
// .claude/rules/general.md "Dates and time zones".
//
// The date LIBRARIES (moment, dayjs, ...) are banned in boundaries.js instead - same
// rule name (no-restricted-imports) as the package boundary, and flat config doesn't
// merge two blocks setting the same rule (the later one silently wins).

const USE_DATETIME_MODULE =
  "Use @archetype/core's datetime module instead (useDateFormatter(), <FormattedInstant/>, " +
  "<FormattedCalendarDate/>, <RelativeTime/>, getRequestDateFormatter()) - it formats in " +
  "the VIEWER's time zone with the shared presets. See .claude/rules/general.md " +
  '"Dates and time zones".';

/** @type {import('eslint').Linter.Config[]} */
module.exports = [
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "Intl", property: "DateTimeFormat", message: USE_DATETIME_MODULE },
        { object: "Intl", property: "RelativeTimeFormat", message: USE_DATETIME_MODULE },
        { property: "toLocaleDateString", message: USE_DATETIME_MODULE },
        { property: "toLocaleTimeString", message: USE_DATETIME_MODULE },
        {
          property: "toLocaleString",
          message:
            USE_DATETIME_MODULE +
            " (For a number, add a shared number formatter next to it rather than calling this directly.)",
        },
        {
          property: "getTimezoneOffset",
          message:
            "A time-zone offset is per date (daylight saving) and per viewer - never do zone " +
            "math by hand. " +
            USE_DATETIME_MODULE,
        },
        {
          property: "datetime",
          message:
            "Use InstantSchema (a moment in time) or CalendarDateSchema (a day, 'YYYY-MM-DD') " +
            "from @archetype/core for date fields - one definition of a valid backend date " +
            "for the whole app (z.string().datetime() alone rejects the '+00:00' offset the " +
            "backend sends).",
        },
      ],
    },
  },
  // The datetime module itself is the one place allowed to use them.
  {
    files: ["**/datetime/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-properties": "off",
    },
  },
];
