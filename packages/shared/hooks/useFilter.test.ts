import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFilter } from "./useFilter";

interface Ticket {
  id: string;
  status: "open" | "closed";
  priority: "low" | "high";
}

const tickets: Ticket[] = [
  { id: "1", status: "open", priority: "high" },
  { id: "2", status: "open", priority: "low" },
  { id: "3", status: "closed", priority: "high" },
];

function setup() {
  return renderHook(() =>
    useFilter<Ticket, { status: "all" | Ticket["status"]; priority: "all" | Ticket["priority"] }>({
      initialFilters: { status: "all", priority: "all" },
      predicates: {
        status: (item, value) => value === "all" || item.status === value,
        priority: (item, value) => value === "all" || item.priority === value,
      },
    }),
  );
}

describe("useFilter", () => {
  it("passes every item through when every filter is at its 'off' value", () => {
    const { result } = setup();

    expect(result.current.filter(tickets)).toEqual(tickets);
  });

  it("applies a single active filter", () => {
    const { result } = setup();

    act(() => result.current.setFilter("status", "open"));

    expect(result.current.filter(tickets).map((t) => t.id)).toEqual(["1", "2"]);
  });

  it("combines 2 active filters with AND, not OR", () => {
    const { result } = setup();

    act(() => {
      result.current.setFilter("status", "open");
      result.current.setFilter("priority", "high");
    });

    expect(result.current.filter(tickets).map((t) => t.id)).toEqual(["1"]);
  });

  it("resetFilters restores the initial filter values", () => {
    const { result } = setup();

    act(() => result.current.setFilter("status", "closed"));
    expect(result.current.filter(tickets)).toHaveLength(1);

    act(() => result.current.resetFilters());

    expect(result.current.filters).toEqual({ status: "all", priority: "all" });
    expect(result.current.filter(tickets)).toHaveLength(3);
  });
});
