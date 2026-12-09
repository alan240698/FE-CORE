import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSort } from "./useSort";

interface Row {
  id: string;
  name: string;
  age: number;
}

const rows: Row[] = [
  { id: "b", name: "Bob", age: 40 },
  { id: "a", name: "Alice", age: 25 },
  { id: "c", name: "Carol", age: 32 },
];

const comparators = {
  name: (a: Row, b: Row) => a.name.localeCompare(b.name),
  age: (a: Row, b: Row) => a.age - b.age,
};

describe("useSort", () => {
  it("returns items unsorted (same reference) when no key is chosen", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    expect(result.current.sortKey).toBeUndefined();
    expect(result.current.sort(rows)).toBe(rows);
  });

  it("sorts ascending by the chosen key", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    act(() => result.current.setSort("age"));

    expect(result.current.sort(rows).map((r) => r.id)).toEqual(["a", "c", "b"]);
  });

  it("sorts descending when direction is desc", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    act(() => result.current.setSort("name", "desc"));

    expect(result.current.sort(rows).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });

  it("toggleSort on a new key starts ascending", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    act(() => result.current.toggleSort("name"));

    expect(result.current.sortKey).toBe("name");
    expect(result.current.direction).toBe("asc");
  });

  it("toggleSort on the same key flips direction instead of resetting it", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    act(() => result.current.toggleSort("age"));
    expect(result.current.direction).toBe("asc");

    act(() => result.current.toggleSort("age"));
    expect(result.current.direction).toBe("desc");
    expect(result.current.sortKey).toBe("age");
  });

  it("does not mutate the original array", () => {
    const original = [...rows];

    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));
    act(() => result.current.setSort("age"));
    result.current.sort(rows);

    expect(rows).toEqual(original);
  });

  it("two toggleSort calls in one batch see each other (asc, then desc)", () => {
    const { result } = renderHook(() => useSort<Row, keyof typeof comparators>({ comparators }));

    act(() => {
      result.current.toggleSort("age");
      result.current.toggleSort("age");
    });

    expect(result.current.sortKey).toBe("age");
    expect(result.current.direction).toBe("desc");
  });

  it("sorts by an empty-string key instead of treating it as no key", () => {
    const byEmpty = { "": (a: Row, b: Row) => a.age - b.age };
    const { result } = renderHook(() =>
      useSort<Row, keyof typeof byEmpty>({ comparators: byEmpty, initialKey: "" }),
    );

    expect(result.current.sort(rows).map((r) => r.id)).toEqual(["a", "c", "b"]);
  });

  it("returns items unchanged when the active key has no comparator", () => {
    const { result, rerender } = renderHook(
      ({ current }: { current: Record<string, (a: Row, b: Row) => number> }) =>
        useSort<Row, string>({ comparators: current, initialKey: "age" }),
      { initialProps: { current: comparators as Record<string, (a: Row, b: Row) => number> } },
    );

    rerender({ current: { name: comparators.name } });

    expect(result.current.sort(rows)).toBe(rows);
  });
});
