import { describe, it, expect } from "vitest";
import { isTimeZone, resolveTimeZone } from "@archetype/i18n";
import { ORG_DEFAULT_TIME_ZONE, parseDefaultTimeZone } from "./defaultTimeZone";
import { choosePreferredTimeZone } from "./TimeZoneSync";

describe("isTimeZone", () => {
  it("accepts real IANA zones", () => {
    for (const zone of [
      "Asia/Ho_Chi_Minh",
      "Europe/Paris",
      "UTC",
      "America/Argentina/Buenos_Aires",
    ]) {
      expect(isTimeZone(zone)).toBe(true);
    }
  });

  it("rejects unknown zones and anything that isn't shaped like one", () => {
    for (const value of [
      "Mars/Base",
      "",
      "Asia/Ho Chi Minh",
      "../../etc/passwd",
      "<script>",
      "Asia/Ho_Chi_Minh; path=/",
      "A".repeat(65),
      null,
      undefined,
    ]) {
      expect(isTimeZone(value)).toBe(false);
    }
  });

  it("resolveTimeZone takes the first valid candidate, else the fallback", () => {
    expect(resolveTimeZone([null, "bogus", "Europe/Paris", "UTC"], "Asia/Ho_Chi_Minh")).toBe(
      "Europe/Paris",
    );
    expect(resolveTimeZone([undefined, "bogus"], "Asia/Ho_Chi_Minh")).toBe("Asia/Ho_Chi_Minh");
  });
});

describe("parseDefaultTimeZone", () => {
  it("defaults to the org zone when unset", () => {
    expect(parseDefaultTimeZone(undefined)).toBe(ORG_DEFAULT_TIME_ZONE);
  });

  it("accepts a real zone and throws on a typo - the build must fail loudly", () => {
    expect(parseDefaultTimeZone("Europe/Paris")).toBe("Europe/Paris");
    expect(() => parseDefaultTimeZone("Asia/Ho_Chi_Min")).toThrow(/IANA/);
    expect(() => parseDefaultTimeZone("")).toThrow();
  });
});

describe("choosePreferredTimeZone", () => {
  it("1. the profile zone wins over everything", () => {
    expect(
      choosePreferredTimeZone({
        profileTimeZone: "Europe/Paris",
        hasSavedTimeZone: true,
        browserTimeZone: "Asia/Ho_Chi_Minh",
      }),
    ).toBe("Europe/Paris");
  });

  it("2. without a profile zone, a saved choice is kept", () => {
    expect(
      choosePreferredTimeZone({
        profileTimeZone: null,
        hasSavedTimeZone: true,
        browserTimeZone: "Europe/Paris",
      }),
    ).toBeNull();
  });

  it("3. first visit: the browser's zone", () => {
    expect(
      choosePreferredTimeZone({
        profileTimeZone: null,
        hasSavedTimeZone: false,
        browserTimeZone: "Europe/Paris",
      }),
    ).toBe("Europe/Paris");
  });

  it("ignores an invalid profile or browser zone", () => {
    expect(
      choosePreferredTimeZone({
        profileTimeZone: "Mars/Base",
        hasSavedTimeZone: false,
        browserTimeZone: "bogus",
      }),
    ).toBeNull();
  });
});
