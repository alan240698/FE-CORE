import { describe, it, expect } from "vitest";
import {
  DEFAULT_AFTER_SIGN_IN_PATH,
  LOGIN_PATH,
  SSO_CALLBACK_PATH,
  buildLoginPath,
  buildSsoCallbackPath,
  resolveReturnTo,
} from "./authRoutes";

describe("resolveReturnTo", () => {
  it("keeps a safe in-app path", () => {
    expect(resolveReturnTo("/it-ticket")).toBe("/it-ticket");
  });

  it("falls back for an unsafe or missing value", () => {
    expect(resolveReturnTo("https://evil.example.com")).toBe(DEFAULT_AFTER_SIGN_IN_PATH);
    expect(resolveReturnTo(null)).toBe(DEFAULT_AFTER_SIGN_IN_PATH);
  });

  it("never returns to a sign-in page (would loop)", () => {
    expect(resolveReturnTo(LOGIN_PATH)).toBe(DEFAULT_AFTER_SIGN_IN_PATH);
    expect(resolveReturnTo(SSO_CALLBACK_PATH)).toBe(DEFAULT_AFTER_SIGN_IN_PATH);
  });
});

describe("buildLoginPath / buildSsoCallbackPath", () => {
  it("carries a safe returnTo", () => {
    expect(buildLoginPath("/it-ticket/tickets?x=1")).toBe(
      "/login?returnTo=%2Fit-ticket%2Ftickets%3Fx%3D1",
    );
    expect(buildSsoCallbackPath("/it-ticket")).toBe("/auth/sso/callback?returnTo=%2Fit-ticket");
  });

  it("omits returnTo when it is the default destination or unsafe", () => {
    expect(buildLoginPath()).toBe(LOGIN_PATH);
    expect(buildLoginPath("//evil.example.com")).toBe(LOGIN_PATH);
    expect(buildSsoCallbackPath("/")).toBe(SSO_CALLBACK_PATH);
  });
});
