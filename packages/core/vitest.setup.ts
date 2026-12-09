import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// RTL auto-cleanup only registers with `globals: true` (off here); without it DOM leaks
// between tests.
afterEach(() => {
  cleanup();
});

// "server-only" throws outside a React Server environment; tests run server modules directly.
vi.mock("server-only", () => ({}));
