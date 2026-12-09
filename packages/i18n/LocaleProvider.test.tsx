import { describe, it, expect, afterEach } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { LocaleProvider, useLocale } from "./LocaleProvider";
import type { Locale } from "./constants";

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider initialLocale="en" initialTimeZone="UTC">
      {children}
    </LocaleProvider>
  );
}

function clearCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (name) document.cookie = `${name}=; path=/; max-age=0`;
  }
}

afterEach(() => {
  cleanup();
  clearCookies();
  document.documentElement.lang = "";
});

describe("LocaleProvider", () => {
  it("starts from the server-provided values", () => {
    const { result } = renderHook(() => useLocale(), { wrapper });
    expect(result.current.locale).toBe("en");
    expect(result.current.timeZone).toBe("UTC");
  });

  it("setLocale updates the context, the cookie and <html lang>", () => {
    const { result } = renderHook(() => useLocale(), { wrapper });

    act(() => result.current.setLocale("vi"));

    expect(result.current.locale).toBe("vi");
    expect(document.cookie).toContain("locale=vi");
    expect(document.documentElement.lang).toBe("vi");
  });

  it("removes the legacy cookie when it writes the new one", () => {
    document.cookie = "locale=vi; path=/";
    const { result } = renderHook(() => useLocale(), { wrapper });

    act(() => result.current.setLocale("en"));

    expect(document.cookie).toContain("archetype-locale=en");
    expect(document.cookie.split("; ")).not.toContain("locale=vi");
  });

  it("setLocale ignores an unsupported value (e.g. from an untyped select)", () => {
    const { result } = renderHook(() => useLocale(), { wrapper });

    act(() => result.current.setLocale("fr" as Locale));

    expect(result.current.locale).toBe("en");
    expect(document.cookie).not.toContain("locale=");
  });

  it("setTimeZone stores a valid zone and ignores an invalid one", () => {
    const { result } = renderHook(() => useLocale(), { wrapper });

    act(() => result.current.setTimeZone("Not/AZone"));
    expect(result.current.timeZone).toBe("UTC");

    act(() => result.current.setTimeZone("Asia/Ho_Chi_Minh"));
    expect(result.current.timeZone).toBe("Asia/Ho_Chi_Minh");
    expect(document.cookie).toContain(`timezone=${encodeURIComponent("Asia/Ho_Chi_Minh")}`);
  });

  it("useLocale throws a clear error outside the provider", () => {
    expect(() => renderHook(() => useLocale())).toThrow(/LocaleProvider/);
  });
});
