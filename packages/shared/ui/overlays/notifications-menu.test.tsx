import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Ticket } from "lucide-react";
import { NotificationsMenu } from "./notifications-menu";
import type { NotificationItem } from "./notifications-menu";

const LABELS = {
  dialogLabel: "Notifications",
  bellLabel: "Notifications",
  unreadAriaLabel: (count: number) => `Notifications, ${count} unread`,
  markAllReadLabel: "Mark all read",
  unreadDotLabel: "Unread",
  emptyLabel: "No notifications",
};

const ITEMS: NotificationItem[] = [
  { id: "a", icon: Ticket, title: "First", body: "Body", time: "1m", unread: true },
  { id: "b", icon: Ticket, title: "Second", body: "Body", time: "2m", unread: false },
];

describe("NotificationsMenu", () => {
  it("labels the bell with the unread count and announces it in a status region", () => {
    render(<NotificationsMenu items={ITEMS} labels={LABELS} />);

    const bell = screen.getByRole("button", { name: "Notifications, 1 unread" });
    expect(bell.getAttribute("aria-haspopup")).toBe("dialog");
    expect(screen.getByRole("status").textContent).toBe("Notifications, 1 unread");
  });

  it("gives an unread entry real screen-reader text, not an ignored aria-label", () => {
    render(<NotificationsMenu items={ITEMS} labels={LABELS} />);
    fireEvent.click(screen.getByRole("button", { name: "Notifications, 1 unread" }));

    expect(screen.getByRole("button", { name: /First.*Unread/ })).toBeTruthy();
  });

  it("keeps the same bell element (and focus) when the last unread is marked read", () => {
    const onRead = vi.fn();
    render(<NotificationsMenu items={ITEMS} labels={LABELS} onRead={onRead} />);

    const bell = screen.getByRole("button", { name: "Notifications, 1 unread" });
    bell.focus();
    fireEvent.click(bell);

    const dialog = screen.getByRole("dialog", { name: "Notifications" });
    expect(document.activeElement).toBe(dialog);

    fireEvent.click(screen.getByRole("button", { name: /First/ }));

    expect(onRead).toHaveBeenCalledWith(["a"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Notifications" })).toBe(bell);
    expect(document.activeElement).toBe(bell);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("closes on Escape, marked handled, returning focus to the bell", () => {
    render(<NotificationsMenu items={ITEMS} labels={LABELS} />);
    const bell = screen.getByRole("button", { name: "Notifications, 1 unread" });
    fireEvent.click(bell);

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => {
      screen.getByRole("dialog").dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(bell);
  });

  it("marks all unread as read once", () => {
    const onRead = vi.fn();
    render(<NotificationsMenu items={ITEMS} labels={LABELS} onRead={onRead} />);
    fireEvent.click(screen.getByRole("button", { name: "Notifications, 1 unread" }));

    const markAll = screen.getByRole("button", { name: "Mark all read" });
    fireEvent.click(markAll);

    expect(onRead).toHaveBeenCalledTimes(1);
    expect(onRead).toHaveBeenCalledWith(["a"]);
    expect((markAll as HTMLButtonElement).disabled).toBe(true);
  });
});
