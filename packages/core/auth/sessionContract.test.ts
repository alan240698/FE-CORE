import { describe, it, expect } from "vitest";
import {
  SESSION_ACTIONS,
  inferLoginMethod,
  isSessionAction,
  toPermissionList,
  toSessionPayload,
  toSessionUser,
} from "./sessionContract";
import { makeTokenPayload, makeUserPayload } from "./testing/fixtures";

describe("isSessionAction", () => {
  it("accepts every declared action and nothing else", () => {
    for (const action of SESSION_ACTIONS) expect(isSessionAction(action)).toBe(true);
    expect(isSessionAction("delete-everything")).toBe(false);
    expect(isSessionAction("")).toBe(false);
  });
});

describe("toSessionUser", () => {
  it("maps Laravel's snake_case user to this app's camelCase user", () => {
    expect(toSessionUser(makeUserPayload({ avatar_url: "https://x/a.png" }))).toEqual({
      id: "1",
      email: "a@archetype-group.com",
      displayName: "Nguyen Van A",
      avatarUrl: "https://x/a.png",
      timeZone: null,
    });
  });

  it("takes the profile time zone once the backend sends one (backend ticket 7)", () => {
    expect(toSessionUser(makeUserPayload({ timezone: "Europe/Paris" })).timeZone).toBe(
      "Europe/Paris",
    );
  });

  it("drops an invalid time zone at the boundary - it must never reach Intl", () => {
    for (const timezone of ["Mars/Base", "<script>", "", null, undefined]) {
      expect(toSessionUser(makeUserPayload({ timezone })).timeZone).toBeNull();
    }
  });
});

describe("toPermissionList", () => {
  it("returns an empty list when permissions is missing", () => {
    expect(toPermissionList(undefined)).toEqual([]);
  });

  it("keeps only the granted keys", () => {
    expect(toPermissionList({ access_admin_console: true, manage_users: false })).toEqual([
      "access_admin_console",
    ]);
  });
});

describe("inferLoginMethod", () => {
  it("is sso for an SSO-linked account", () => {
    expect(inferLoginMethod(makeUserPayload({ sso_provider: "azure" }))).toBe("sso");
  });

  it("is password otherwise", () => {
    expect(inferLoginMethod(makeUserPayload({ sso_provider: null }))).toBe("password");
  });
});

describe("toSessionPayload", () => {
  it("builds the browser-safe payload, never including the refresh token", () => {
    const payload = toSessionPayload(makeTokenPayload(), "sso");

    expect(payload).toEqual({
      accessToken: "access-token-1",
      user: {
        id: "1",
        email: "a@archetype-group.com",
        displayName: "Nguyen Van A",
        avatarUrl: null,
        timeZone: null,
      },
      permissions: ["access_admin_console"],
      role: "staff",
      loginMethod: "sso",
    });
    expect(JSON.stringify(payload)).not.toContain("refresh-token-1");
  });

  it("infers the login method from the user when none is given", () => {
    const payload = toSessionPayload(
      makeTokenPayload({ user: makeUserPayload({ sso_provider: "azure" }) }),
    );
    expect(payload.loginMethod).toBe("sso");
  });
});
