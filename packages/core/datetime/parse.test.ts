import { describe, it, expect } from "vitest";
import { isInstantString, normalizeCalendarDate, parseCalendarDate, parseInstant } from "./parse";

describe("parseInstant", () => {
  it("reads both zone forms the backend sends today", () => {
    expect(parseInstant("2026-12-07T03:00:00Z")?.toISOString()).toBe("2026-12-07T03:00:00.000Z");
    expect(parseInstant("2026-12-07T10:00:00+07:00")?.toISOString()).toBe(
      "2026-12-07T03:00:00.000Z",
    );
    expect(parseInstant("2026-12-07T03:00:00+00:00")?.toISOString()).toBe(
      "2026-12-07T03:00:00.000Z",
    );
  });

  it("truncates Laravel's microseconds to milliseconds", () => {
    expect(parseInstant("2026-12-07T03:00:00.123456Z")?.toISOString()).toBe(
      "2026-12-07T03:00:00.123Z",
    );
  });

  it("rejects strings without a zone instead of guessing the machine's zone", () => {
    expect(parseInstant("2026-12-07 10:00:00")).toBeNull();
    expect(parseInstant("2026-12-07T10:00:00")).toBeNull();
    // `new Date()` would read this as 12 July.
    expect(parseInstant("07/12/2026 10:00")).toBeNull();
    expect(parseInstant("07 Dec 2026 10:00")).toBeNull();
  });

  it("rejects garbage, impossible values and empty input", () => {
    expect(parseInstant("not a date")).toBeNull();
    expect(parseInstant("2026-13-01T00:00:00Z")).toBeNull();
    expect(parseInstant("")).toBeNull();
    expect(parseInstant(null)).toBeNull();
    expect(parseInstant(undefined)).toBeNull();
    expect(parseInstant(Number.NaN)).toBeNull();
    expect(parseInstant(new Date("x"))).toBeNull();
  });

  it("accepts epoch ms and Date, returning a copy", () => {
    const original = new Date("2026-12-07T03:00:00Z");
    const parsed = parseInstant(original);

    expect(parsed?.getTime()).toBe(original.getTime());
    expect(parsed).not.toBe(original);
    expect(parseInstant(original.getTime())?.getTime()).toBe(original.getTime());
  });

  it("isInstantString agrees", () => {
    expect(isInstantString("2026-12-07T03:00:00Z")).toBe(true);
    expect(isInstantString("2026-12-07")).toBe(false);
  });
});

describe("parseCalendarDate", () => {
  it("reads a real day", () => {
    expect(parseCalendarDate("2026-12-07")).toEqual({ year: 2026, month: 12, day: 7 });
    expect(parseCalendarDate("2028-02-29")).toEqual({ year: 2028, month: 2, day: 29 });
  });

  it("rejects days that don't exist and other shapes", () => {
    expect(parseCalendarDate("2026-02-30")).toBeNull();
    expect(parseCalendarDate("2026-02-29")).toBeNull();
    expect(parseCalendarDate("2026-12-7")).toBeNull();
    expect(parseCalendarDate("07/12/2026")).toBeNull();
    expect(parseCalendarDate(null)).toBeNull();
  });
});

describe("normalizeCalendarDate", () => {
  it("keeps a plain date as is", () => {
    expect(normalizeCalendarDate("2026-12-07")).toBe("2026-12-07");
  });

  it("takes the date part of Laravel's legacy midnight-UTC form, without any zone shift", () => {
    expect(normalizeCalendarDate("2026-12-07T00:00:00.000000Z")).toBe("2026-12-07");
    expect(normalizeCalendarDate("2026-12-07T00:00:00Z")).toBe("2026-12-07");
  });

  it("rejects a real timestamp - that's an instant, not a calendar date", () => {
    expect(normalizeCalendarDate("2026-12-07T10:00:00Z")).toBeNull();
    expect(normalizeCalendarDate("2026-12-07T00:00:00+07:00")).toBeNull();
  });
});
