import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// RTL only auto-cleans up with test globals, which this repo doesn't enable;
// without this the DOM leaks between tests in the same file.
afterEach(() => {
  cleanup();
});
