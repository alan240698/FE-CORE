// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { act, render, screen } from "@testing-library/react";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { NOW_TICK_INTERVAL_MS } from "./constants";
import { FormattedCalendarDate, FormattedInstant, RelativeTime } from "./DateTimeText";

function Regional({
  locale = "en",
  timeZone = "Asia/Ho_Chi_Minh",
  children,
}: {
  locale?: Locale;
  timeZone?: string;
  children: ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      {children}
    </LocaleProvider>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("FormattedInstant", () => {
  it("renders a semantic <time> in the viewer's zone, with the exact moment in the tooltip", () => {
    render(
      <Regional>
        <FormattedInstant value="2026-12-07T03:00:00+00:00" />
      </Regional>,
    );

    const time = screen.getByText("7 Dec 2026, 10:00");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-12-07T03:00:00.000Z");
    expect(time.getAttribute("title")).toMatch(/GMT\+7/);
  });

  it("renders a placeholder without a datetime attribute for unreadable input", () => {
    render(
      <Regional>
        <FormattedInstant value="07/12/2026 10:00" />
      </Regional>,
    );

    const time = screen.getByText("—");
    expect(time).not.toHaveAttribute("datetime");
  });

  it("server HTML and the browser's first render agree (hydration-safe)", () => {
    const ui = (
      <Regional timeZone="Europe/Paris">
        <FormattedInstant value="2026-12-07T03:00:00Z" preset="time" />
      </Regional>
    );

    expect(renderToString(ui)).toContain("04:00");
    render(ui);
    expect(screen.getByText("04:00")).toBeInTheDocument();
  });
});

describe("FormattedCalendarDate", () => {
  it("shows the day as written, even west of UTC", () => {
    render(
      <Regional timeZone="America/Los_Angeles">
        <FormattedCalendarDate value="2026-12-07T00:00:00.000000Z" preset="dateNumeric" />
      </Regional>,
    );

    expect(screen.getByText("07/12/2026")).toHaveAttribute("datetime", "2026-12-07");
  });
});

describe("RelativeTime", () => {
  it("renders the absolute date on the server - no 'now' to agree on", () => {
    const html = renderToString(
      <Regional timeZone="UTC">
        <RelativeTime value="2026-12-07T03:00:00Z" />
      </Regional>,
    );

    expect(html).toContain("7 Dec 2026, 03:00");
  });

  it("shows relative wording in the browser and refreshes it on the shared tick", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T03:05:00Z"));

    render(
      <Regional timeZone="UTC">
        <RelativeTime value="2026-12-07T03:00:00Z" />
      </Regional>,
    );

    expect(screen.getByText("5 minutes ago")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(NOW_TICK_INTERVAL_MS);
    });

    expect(screen.getByText("6 minutes ago")).toBeInTheDocument();
  });

  it("follows a language switch", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T03:05:00Z"));

    render(
      <Regional locale="vi" timeZone="UTC">
        <RelativeTime value="2026-12-07T03:00:00Z" />
      </Regional>,
    );

    expect(screen.getByText("5 phút trước")).toBeInTheDocument();
  });
});
