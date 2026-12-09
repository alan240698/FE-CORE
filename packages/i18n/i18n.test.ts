import { describe, it, expect } from "vitest";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocale,
  isTimeZone,
  pickMessages,
  resolveTimeZone,
} from "./index";

const messages = { en: { hello: "Hello" }, vi: { hello: "Xin chào" } };

describe("isLocale / pickMessages", () => {
  it("accepts only supported locales", () => {
    for (const locale of SUPPORTED_LOCALES) expect(isLocale(locale)).toBe(true);
    for (const value of ["", "EN", "fr", "en-US", null, undefined, "__proto__"]) {
      expect(isLocale(value)).toBe(false);
    }
  });

  it("picks the requested locale's messages", () => {
    expect(pickMessages("vi", messages).hello).toBe("Xin chào");
  });

  it("falls back to the default locale for a missing or tampered cookie value", () => {
    for (const raw of [undefined, null, "", "xx", "vi; path=/"]) {
      expect(pickMessages(raw, messages)).toBe(messages[DEFAULT_LOCALE]);
    }
  });
});

describe("isTimeZone / resolveTimeZone", () => {
  it("accepts real IANA zones", () => {
    for (const zone of ["UTC", "Asia/Ho_Chi_Minh", "America/Argentina/Buenos_Aires", "Etc/GMT+7"]) {
      expect(isTimeZone(zone)).toBe(true);
    }
  });

  it("rejects anything else before it reaches Intl", () => {
    for (const zone of ["", null, undefined, "Mars/Base", "../etc", "<script>", "a".repeat(65)]) {
      expect(isTimeZone(zone)).toBe(false);
    }
  });

  it("returns the first valid candidate, else the fallback", () => {
    expect(resolveTimeZone([null, "Bad/Zone", "Asia/Tokyo", "UTC"], "UTC")).toBe("Asia/Tokyo");
    expect(resolveTimeZone([undefined, "nope"], "Asia/Ho_Chi_Minh")).toBe("Asia/Ho_Chi_Minh");
  });
});
