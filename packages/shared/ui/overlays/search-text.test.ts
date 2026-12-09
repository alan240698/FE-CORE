import { describe, expect, it } from "vitest";
import { getNextListIndex } from "./list-navigation";
import { findFoldedRange, foldSearchText, includesEveryWord, toSearchWords } from "./search-text";

describe("foldSearchText", () => {
  it("drops case and Vietnamese diacritics, including đ", () => {
    expect(foldSearchText("Trang chủ")).toBe("trang chu");
    expect(foldSearchText("ĐƠN NGHỈ PHÉP")).toBe("don nghi phep");
  });

  it("folds decomposed (NFD) input the same as precomposed", () => {
    expect(foldSearchText("chủ")).toBe(foldSearchText("chủ"));
  });
});

describe("toSearchWords / includesEveryWord", () => {
  it("matches with or without diacritics, in any word order", () => {
    const text = foldSearchText("Trang chủ - Tổng quan");

    expect(includesEveryWord(text, toSearchWords("trang chu"))).toBe(true);
    expect(includesEveryWord(text, toSearchWords("  QUAN   trang "))).toBe(true);
    expect(includesEveryWord(text, toSearchWords("trang khác"))).toBe(false);
  });
});

describe("findFoldedRange", () => {
  it("returns the range of the original characters", () => {
    const text = "Trang chủ";
    const range = findFoldedRange(text, "chu");

    expect(range).toEqual({ start: 6, end: 9 });
    expect(text.slice(range?.start, range?.end)).toBe("chủ");
  });

  it("covers trailing combining marks of decomposed text", () => {
    const text = "chủ de";
    const range = findFoldedRange(text, "chu");

    expect(text.slice(range?.start, range?.end)).toBe("chủ");
  });

  it("returns null for no match or an empty query", () => {
    expect(findFoldedRange("Trang chủ", "xyz")).toBeNull();
    expect(findFoldedRange("Trang chủ", "")).toBeNull();
  });
});

describe("getNextListIndex", () => {
  it("wraps arrows around and jumps with Home/End", () => {
    expect(getNextListIndex("ArrowDown", 2, 3)).toBe(0);
    expect(getNextListIndex("ArrowUp", 0, 3)).toBe(2);
    expect(getNextListIndex("Home", 1, 3)).toBe(0);
    expect(getNextListIndex("End", 1, 3)).toBe(2);
  });

  it("starts at the top (down) or bottom (up) with no current entry", () => {
    expect(getNextListIndex("ArrowDown", -1, 3)).toBe(0);
    expect(getNextListIndex("ArrowUp", -1, 3)).toBe(2);
  });

  it("returns null for an empty list", () => {
    expect(getNextListIndex("ArrowDown", 0, 0)).toBeNull();
  });
});
