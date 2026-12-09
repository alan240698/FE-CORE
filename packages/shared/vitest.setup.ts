import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// RTL auto-cleanup only registers with `test.globals: true` (unset here); without this,
// DOM leaks between tests.
afterEach(() => {
  cleanup();
});
