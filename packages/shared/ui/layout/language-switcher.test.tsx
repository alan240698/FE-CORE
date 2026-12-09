import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LocaleProvider } from "@archetype/i18n";
import { LanguageSwitcher } from "./language-switcher";

function renderSwitcher() {
  return render(
    <LocaleProvider initialLocale="en" initialTimeZone="UTC">
      <LanguageSwitcher ariaLabel="Language" />
    </LocaleProvider>,
  );
}

describe("LanguageSwitcher", () => {
  it("is a labelled group of toggle buttons, each in its own language", () => {
    renderSwitcher();

    expect(screen.getByRole("group", { name: "Language" })).toBeTruthy();
    const english = screen.getByRole("button", { name: "EN" });
    const vietnamese = screen.getByRole("button", { name: "VI" });

    expect(english.getAttribute("lang")).toBe("en");
    expect(vietnamese.getAttribute("lang")).toBe("vi");
    expect(english.getAttribute("aria-pressed")).toBe("true");
    expect(vietnamese.getAttribute("aria-pressed")).toBe("false");
  });

  it("switches the locale", () => {
    renderSwitcher();

    fireEvent.click(screen.getByRole("button", { name: "VI" }));

    expect(screen.getByRole("button", { name: "VI" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "EN" }).getAttribute("aria-pressed")).toBe("false");
  });
});
