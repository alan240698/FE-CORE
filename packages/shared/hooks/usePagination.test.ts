import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePagination } from "./usePagination";

describe("usePagination", () => {
  it("computes totalPages and the first page's slice indices", () => {
    const { result } = renderHook(() => usePagination({ totalItems: 45, initialPageSize: 10 }));

    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(5);
    expect(result.current.startIndex).toBe(0);
    expect(result.current.endIndex).toBe(10);
    expect(result.current.canGoPrevious).toBe(false);
    expect(result.current.canGoNext).toBe(true);
  });

  it("clamps endIndex to totalItems on the last (partial) page", () => {
    const { result } = renderHook(() =>
      usePagination({ totalItems: 45, initialPageSize: 10, initialPage: 5 }),
    );

    expect(result.current.page).toBe(5);
    expect(result.current.startIndex).toBe(40);
    expect(result.current.endIndex).toBe(45);
    expect(result.current.canGoNext).toBe(false);
  });

  it("clamps an out-of-range initialPage down to the last real page", () => {
    const { result } = renderHook(() =>
      usePagination({ totalItems: 10, initialPageSize: 10, initialPage: 99 }),
    );

    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(1);
  });

  it("never reports fewer than 1 total page, even with 0 items", () => {
    const { result } = renderHook(() => usePagination({ totalItems: 0, initialPageSize: 10 }));

    expect(result.current.totalPages).toBe(1);
    expect(result.current.page).toBe(1);
    expect(result.current.startIndex).toBe(0);
    expect(result.current.endIndex).toBe(0);
  });

  it("nextPage/previousPage move one page and stop at the edges", () => {
    const { result } = renderHook(() => usePagination({ totalItems: 25, initialPageSize: 10 }));

    act(() => result.current.nextPage());
    expect(result.current.page).toBe(2);

    act(() => result.current.nextPage());
    expect(result.current.page).toBe(3);

    // Already on the last page - stepping further does not go past it.
    act(() => result.current.nextPage());
    expect(result.current.page).toBe(3);

    act(() => result.current.previousPage());
    expect(result.current.page).toBe(2);
  });

  it("goToPage jumps directly and clamps an invalid target", () => {
    const { result } = renderHook(() => usePagination({ totalItems: 25, initialPageSize: 10 }));

    act(() => result.current.goToPage(2));
    expect(result.current.page).toBe(2);

    act(() => result.current.goToPage(999));
    expect(result.current.page).toBe(3);

    act(() => result.current.goToPage(-5));
    expect(result.current.page).toBe(1);
  });

  it("setPageSize changes the page size and resets to page 1", () => {
    const { result } = renderHook(() => usePagination({ totalItems: 25, initialPageSize: 10 }));

    act(() => result.current.goToPage(3));
    expect(result.current.page).toBe(3);

    act(() => result.current.setPageSize(5));
    expect(result.current.pageSize).toBe(5);
    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(5);
  });

  it("re-clamps automatically when totalItems shrinks below the current page (e.g. a filter narrows the list)", () => {
    const { result, rerender } = renderHook(
      ({ totalItems }) => usePagination({ totalItems, initialPageSize: 10 }),
      {
        initialProps: { totalItems: 45 },
      },
    );

    act(() => result.current.goToPage(5));
    expect(result.current.page).toBe(5);

    rerender({ totalItems: 12 });

    expect(result.current.totalPages).toBe(2);
    expect(result.current.page).toBe(2);
  });
});
