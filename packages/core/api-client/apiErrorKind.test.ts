import { describe, it, expect } from "vitest";
import { getApiErrorKind } from "./apiErrorKind";

describe("getApiErrorKind", () => {
  it.each([
    [{ status: 401 }, "unauthorized"],
    [{ status: 403 }, "forbidden"],
    [{ status: 404 }, "notFound"],
    [{ status: 429 }, "unavailable"],
    [{ status: 503 }, "unavailable"],
    [{ status: "FETCH_ERROR" }, "unavailable"],
    [{ status: "TIMEOUT_ERROR" }, "unavailable"],
    [{ status: 418 }, "unknown"],
    [{ status: "CUSTOM_ERROR" }, "unknown"],
    [{ message: "thrown" }, "unknown"],
    [null, "unknown"],
    ["text", "unknown"],
  ])("%j -> %s", (error, kind) => {
    expect(getApiErrorKind(error)).toBe(kind);
  });
});
