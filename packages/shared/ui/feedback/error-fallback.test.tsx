import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ErrorFallback } from "./error-fallback";

describe("ErrorFallback", () => {
  it("shows the message and a retry button with the caller's label", () => {
    const reset = vi.fn();
    render(<ErrorFallback title="Something broke" reset={reset} retryLabel="Retry" />);

    expect(screen.getByRole("alert").textContent).toContain("Something broke");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("has no button when there is nothing to retry", () => {
    render(<ErrorFallback title="Page not found" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
