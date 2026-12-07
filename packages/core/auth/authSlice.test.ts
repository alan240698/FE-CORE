import { describe, it, expect } from "vitest";
import { authReducer, setCredentials, clearCredentials } from "./authSlice";
import { makeAuthState } from "./testing/fixtures";

describe("authReducer", () => {
  it("starts empty, with the session not resolved yet", () => {
    expect(authReducer(undefined, { type: "@@INIT" })).toEqual(makeAuthState());
  });

  it("setCredentials stores the access token and marks the session authenticated", () => {
    const state = authReducer(makeAuthState(), setCredentials({ accessToken: "abc123" }));
    expect(state.accessToken).toBe("abc123");
    expect(state.sessionStatus).toBe("authenticated");
  });

  it("setCredentials keeps user/permissions/role/loginMethod when not provided", () => {
    const withUser = makeAuthState({
      accessToken: "old-token",
      user: { id: "1", email: "a@b.com", displayName: "A", avatarUrl: null, timeZone: null },
      permissions: ["it-ticket.read"],
      role: "admin",
      loginMethod: "password",
      sessionStatus: "authenticated",
    });
    const state = authReducer(withUser, setCredentials({ accessToken: "new-token" }));

    expect(state.accessToken).toBe("new-token");
    expect(state.user).toEqual(withUser.user);
    expect(state.permissions).toEqual(withUser.permissions);
    expect(state.role).toBe(withUser.role);
    expect(state.loginMethod).toBe(withUser.loginMethod);
  });

  it("setCredentials overwrites user/permissions/role/loginMethod when provided", () => {
    const state = authReducer(
      makeAuthState({ accessToken: "old", role: "admin", loginMethod: "password" }),
      setCredentials({
        accessToken: "new",
        user: {
          id: "2",
          email: "c@d.com",
          displayName: "C",
          avatarUrl: "https://x/c.png",
          timeZone: null,
        },
        permissions: ["hrm.read"],
        role: "staff",
        loginMethod: "sso",
      }),
    );

    expect(state.user?.id).toBe("2");
    expect(state.permissions).toEqual(["hrm.read"]);
    expect(state.role).toBe("staff");
    expect(state.loginMethod).toBe("sso");
  });

  it("setCredentials can explicitly clear role with null", () => {
    const state = authReducer(
      makeAuthState({ accessToken: "t", role: "admin" }),
      setCredentials({ accessToken: "t", role: null }),
    );
    expect(state.role).toBeNull();
  });

  it("clearCredentials resets everything and marks the session anonymous", () => {
    const loggedIn = makeAuthState({
      accessToken: "abc123",
      user: { id: "1", email: "a@b.com", displayName: "A", avatarUrl: null, timeZone: null },
      permissions: ["it-ticket.read"],
      role: "admin",
      loginMethod: "sso",
      sessionStatus: "authenticated",
    });

    expect(authReducer(loggedIn, clearCredentials())).toEqual(
      makeAuthState({ sessionStatus: "anonymous" }),
    );
  });

  it("never holds a refresh token - it only exists in the HttpOnly cookie", () => {
    expect(Object.keys(makeAuthState())).not.toContain("refreshToken");
  });
});
