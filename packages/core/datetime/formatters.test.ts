import { describe, it, expect } from "vitest";
import { DATE_TIME_PRESETS, INVALID_DATE_TEXT } from "./constants";
import type { DateTimePreset } from "./constants";
import { createDateFormatter } from "./formatters";

const INSTANT = "2026-12-07T03:00:00Z"; // 10:00 in Vietnam, 04:00 in Paris

describe("createDateFormatter - instants", () => {
  it("shows the same instant in each viewer's own zone", () => {
    const hanoi = createDateFormatter({ locale: "en", timeZone: "Asia/Ho_Chi_Minh" });
    const paris = createDateFormatter({ locale: "en", timeZone: "Europe/Paris" });

    expect(hanoi.formatInstant(INSTANT, "time")).toBe("10:00");
    expect(paris.formatInstant(INSTANT, "time")).toBe("04:00");
  });

  it("can cross the date line for the viewer", () => {
    const losAngeles = createDateFormatter({ locale: "en", timeZone: "America/Los_Angeles" });

    // 03:00 UTC on 7 Dec is still the evening of 6 Dec in Los Angeles.
    expect(losAngeles.formatInstant(INSTANT, "dateNumeric")).toBe("06/12/2026");
  });

  it("uses the locale's words and order", () => {
    const en = createDateFormatter({ locale: "en", timeZone: "UTC" });
    const vi = createDateFormatter({ locale: "vi", timeZone: "UTC" });

    expect(en.formatInstant(INSTANT, "date")).toBe("7 Dec 2026");
    expect(vi.formatInstant(INSTANT, "date")).toContain("2026");
    expect(vi.formatInstant(INSTANT, "date")).not.toBe(en.formatInstant(INSTANT, "date"));
  });

  it("formats every preset without throwing", () => {
    const format = createDateFormatter({ locale: "vi", timeZone: "Asia/Ho_Chi_Minh" });

    for (const preset of Object.keys(DATE_TIME_PRESETS) as DateTimePreset[]) {
      expect(format.formatInstant(INSTANT, preset)).not.toBe(INVALID_DATE_TEXT);
    }
  });

  it("names the zone in the dateTimeWithZone preset", () => {
    const format = createDateFormatter({ locale: "en", timeZone: "Asia/Ho_Chi_Minh" });

    expect(format.formatInstant(INSTANT, "dateTimeWithZone")).toMatch(/GMT\+7/);
  });

  it("shows a placeholder, never 'Invalid Date', for unreadable input", () => {
    const format = createDateFormatter({ locale: "en", timeZone: "UTC" });

    expect(format.formatInstant("07/12/2026 10:00")).toBe(INVALID_DATE_TEXT);
    expect(format.formatInstant(null)).toBe(INVALID_DATE_TEXT);
    expect(format.toIsoString("nope")).toBeNull();
    expect(format.toIsoString("2026-12-07T10:00:00+07:00")).toBe("2026-12-07T03:00:00.000Z");
  });
});

describe("createDateFormatter - calendar dates", () => {
  it("never shifts the day, whatever the viewer's zone", () => {
    for (const timeZone of [
      "Pacific/Kiritimati",
      "UTC",
      "America/Los_Angeles",
      "Pacific/Pago_Pago",
    ]) {
      const format = createDateFormatter({ locale: "en", timeZone });

      expect(format.formatCalendarDate("2026-12-07", "dateNumeric")).toBe("07/12/2026");
      // The legacy midnight-UTC form too - the bug this exists to prevent.
      expect(format.formatCalendarDate("2026-12-07T00:00:00.000000Z", "dateNumeric")).toBe(
        "07/12/2026",
      );
    }
  });

  it("shows a placeholder for an impossible day", () => {
    const format = createDateFormatter({ locale: "en", timeZone: "UTC" });

    expect(format.formatCalendarDate("2026-02-30")).toBe(INVALID_DATE_TEXT);
    expect(format.formatCalendarDate(undefined)).toBe(INVALID_DATE_TEXT);
  });
});

describe("createDateFormatter - ranges", () => {
  it("formats a range in the viewer's zone, whichever order it's given in", () => {
    const format = createDateFormatter({ locale: "en", timeZone: "UTC" });
    const forward = format.formatInstantRange(
      "2026-12-07T03:00:00Z",
      "2026-12-09T03:00:00Z",
      "date",
    );

    expect(forward).toMatch(/7.*9 Dec 2026/);
    expect(format.formatInstantRange("2026-12-09T03:00:00Z", "2026-12-07T03:00:00Z", "date")).toBe(
      forward,
    );
    expect(format.formatInstantRange("x", "2026-12-07T03:00:00Z")).toBe(INVALID_DATE_TEXT);
  });
});

describe("createDateFormatter - relative time", () => {
  const now = "2026-12-07T03:00:00Z";
  const format = createDateFormatter({ locale: "en", timeZone: "UTC" });

  it.each([
    ["2026-12-07T02:59:50Z", "now"],
    ["2026-12-07T02:57:00Z", "3 minutes ago"],
    ["2026-12-07T01:00:00Z", "2 hours ago"],
    ["2026-12-06T03:00:00Z", "yesterday"],
    ["2026-12-09T03:00:00Z", "in 2 days"],
    ["2026-11-20T03:00:00Z", "2 weeks ago"],
    ["2025-12-07T03:00:00Z", "last year"],
  ])("%s -> %s", (value, expected) => {
    expect(format.formatRelativeTime(value, now)).toBe(expected);
  });

  it("is localized", () => {
    const vi = createDateFormatter({ locale: "vi", timeZone: "UTC" });

    expect(vi.formatRelativeTime("2026-12-07T02:57:00Z", now)).toBe("3 phút trước");
  });

  it("shows a placeholder for unreadable input", () => {
    expect(format.formatRelativeTime("bad", now)).toBe(INVALID_DATE_TEXT);
  });
});
