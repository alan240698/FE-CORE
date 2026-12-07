import { describe, it, expect } from "vitest";
import { getAuthErrorKind } from "./authErrors";

describe("getAuthErrorKind", () => {
  it.each([
    [{ status: 401 }, "invalidCredentials"],
    [{ status: 422 }, "invalidCredentials"],
    [{ status: 429 }, "tooManyAttempts"],
    [{ status: 503 }, "unavailable"],
    [{ status: "FETCH_ERROR" }, "unavailable"],
    [{ status: "TIMEOUT_ERROR" }, "unavailable"],
    [{ status: 418 }, "unknown"],
    [{ message: "serialized error" }, "unknown"],
    [undefined, "unknown"],
  ])("classifies %j as %s", (error, expected) => {
    expect(getAuthErrorKind(error)).toBe(expected);
  });
});
