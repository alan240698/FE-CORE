// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { render, screen, waitFor } from "@testing-library/react";
import { LocaleProvider, TIME_ZONE_COOKIE_NAME, useLocale } from "@archetype/i18n";
import { authReducer } from "../auth/authSlice";
import { makeAuthState, makeSessionPayload } from "../auth/testing/fixtures";
import { TimeZoneSync } from "./TimeZoneSync";

function CurrentZone() {
  return <output>{useLocale().timeZone}</output>;
}

function renderSync({ profileTimeZone }: { profileTimeZone: string | null }) {
  const user = { ...makeSessionPayload().user, timeZone: profileTimeZone };
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: makeAuthState({ user, sessionStatus: "authenticated" }) },
  });

  render(
    <LocaleProvider initialLocale="en" initialTimeZone="Asia/Ho_Chi_Minh">
      <Provider store={store}>
        <TimeZoneSync />
        <CurrentZone />
      </Provider>
    </LocaleProvider>,
  );
}

function clearTimeZoneCookie() {
  document.cookie = `${TIME_ZONE_COOKIE_NAME}=; path=/; max-age=0`;
}

afterEach(() => {
  clearTimeZoneCookie();
  vi.restoreAllMocks();
});

describe("TimeZoneSync", () => {
  it("switches to the profile's zone and saves it for the next server render", async () => {
    renderSync({ profileTimeZone: "Europe/Paris" });

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Europe/Paris"));
    expect(document.cookie).toContain(`${TIME_ZONE_COOKIE_NAME}=Europe%2FParis`);
  });

  it("on a first visit without a profile zone, adopts the browser's zone", async () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
      ...new Intl.DateTimeFormat().resolvedOptions(),
      timeZone: "America/New_York",
    });

    renderSync({ profileTimeZone: null });

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("America/New_York"));
  });

  it("keeps an already-saved zone when the profile has none", () => {
    document.cookie = `${TIME_ZONE_COOKIE_NAME}=Asia%2FHo_Chi_Minh; path=/`;

    renderSync({ profileTimeZone: null });

    expect(screen.getByRole("status")).toHaveTextContent("Asia/Ho_Chi_Minh");
  });
});
