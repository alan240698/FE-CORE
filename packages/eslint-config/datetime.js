// Dates are shown only through @archetype/core's datetime module. Each API below formats
// in the zone of whatever machine runs it (the server's on SSR - also a hydration
// mismatch) or with its own format. Date libraries are banned in boundaries.js and
// z.string().datetime() in no-raw-date-schema.js (same-rule blocks don't merge).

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
