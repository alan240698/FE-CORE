import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import type { RefObject } from "react";
import { useFocusTrap } from "./useFocusTrap";

/**
 * jsdom has no layout, so `getClientRects()` is always empty and `isFocusable()` would
 * reject everything. Stubbed once for the file.
 */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
    {} as DOMRect,
  ] as unknown as DOMRectList);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

function buildContainer(innerHTML: string): HTMLDivElement {
  const container = document.createElement("div");
  // `tabIndex={-1}` like the real dialogs, so `focusContainer()` can focus the `<div>`.
  container.tabIndex = -1;
  container.innerHTML = innerHTML;
  document.body.appendChild(container);
  return container;
}

function refOf(container: HTMLElement | null): RefObject<HTMLElement | null> {
  return { current: container };
}

/** Dispatches a real, bubbling, cancelable Tab (or Shift+Tab) keydown on `target`. */
function pressTab(target: Element, { shiftKey = false } = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

describe("useFocusTrap", () => {
  it("wraps Tab from the last focusable element back to the first", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const last = container.querySelector<HTMLElement>("#last")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    last.focus();
    const event = pressTab(last);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it("wraps Shift+Tab from the first focusable element back to the last", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const last = container.querySelector<HTMLElement>("#last")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    first.focus();
    const event = pressTab(first, { shiftKey: true });

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it("leaves Tab alone between two non-edge focusable elements", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="middle">Middle</button><button id="last">Last</button>',
    );
    const middle = container.querySelector<HTMLElement>("#middle")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    middle.focus();
    const event = pressTab(middle);

    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(middle);
  });

  it("ignores every key other than Tab", () => {
    const container = buildContainer('<button id="only">Only</button>');
    const only = container.querySelector<HTMLElement>("#only")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    only.focus();
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    only.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it("sends Tab to the container itself when nothing inside is focusable", () => {
    const container = buildContainer("<p>No interactive content.</p>");

    renderHook(() => useFocusTrap(refOf(container), true));

    const event = pressTab(container);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(container);
  });

  it("excludes aria-hidden and disabled elements from the wrap target", () => {
    const container = buildContainer(
      '<button id="first">First</button>' +
        '<button id="hidden" aria-hidden="true">Hidden</button>' +
        '<button id="disabled-btn" disabled>Disabled</button>' +
        '<button id="last">Last</button>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const last = container.querySelector<HTMLElement>("#last")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    last.focus();
    pressTab(last);

    // Wraps to the first focusable element, skipping hidden/disabled ones.
    expect(document.activeElement).toBe(first);
  });

  it("redirects focus back inside when it escapes the container", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    renderHook(() => useFocusTrap(refOf(container), true));

    outside.focus();

    expect(document.activeElement).toBe(first);
  });

  it("redirects escaped focus to the container itself when nothing inside is focusable", () => {
    const container = buildContainer("<p>No interactive content.</p>");
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    renderHook(() => useFocusTrap(refOf(container), true));

    outside.focus();

    expect(document.activeElement).toBe(container);
  });

  it("does nothing while inactive", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const last = container.querySelector<HTMLElement>("#last")!;
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    renderHook(() => useFocusTrap(refOf(container), false));

    last.focus();
    const event = pressTab(last);
    expect(event.defaultPrevented).toBe(false);

    outside.focus();
    expect(document.activeElement).toBe(outside);
  });

  it("does nothing when the container ref is not yet attached", () => {
    expect(() => {
      renderHook(() => useFocusTrap(refOf(null), true));
    }).not.toThrow();
  });

  it("stops intercepting Tab and escaped focus after unmount", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const last = container.querySelector<HTMLElement>("#last")!;
    const outside = document.createElement("button");
    document.body.appendChild(outside);

    const { unmount } = renderHook(() => useFocusTrap(refOf(container), true));
    unmount();

    last.focus();
    const event = pressTab(last);
    expect(event.defaultPrevented).toBe(false);

    outside.focus();
    expect(document.activeElement).toBe(outside);
  });

  it("stops intercepting once `active` turns false, and resumes if it turns true again", () => {
    const container = buildContainer(
      '<button id="first">First</button><button id="last">Last</button>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const last = container.querySelector<HTMLElement>("#last")!;

    const { rerender } = renderHook(({ active }) => useFocusTrap(refOf(container), active), {
      initialProps: { active: true },
    });

    rerender({ active: false });

    last.focus();
    expect(pressTab(last).defaultPrevented).toBe(false);

    rerender({ active: true });

    last.focus();
    expect(pressTab(last).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it("skips elements inside an aria-hidden or inert ancestor", () => {
    const container = buildContainer(
      '<button id="first">First</button>' +
        '<div aria-hidden="true"><button>Hidden</button></div>' +
        "<div inert><button>Inert</button></div>",
    );
    const first = container.querySelector<HTMLElement>("#first")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    first.focus();
    const event = pressTab(first);

    // `first` is the only focusable element, so Tab wraps onto itself.
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it("counts a details summary as focusable", () => {
    const container = buildContainer(
      '<button id="first">First</button><details><summary id="summary">More</summary></details>',
    );
    const first = container.querySelector<HTMLElement>("#first")!;
    const summary = container.querySelector<HTMLElement>("#summary")!;

    renderHook(() => useFocusTrap(refOf(container), true));

    first.focus();
    pressTab(first, { shiftKey: true });

    expect(document.activeElement).toBe(summary);
  });

  it("lets a nested trap handle Tab without the outer trap moving focus too", () => {
    const outer = buildContainer('<div id="inner"></div><button id="outer-last">Outer</button>');
    const inner = outer.querySelector<HTMLElement>("#inner")!;
    inner.tabIndex = -1;
    inner.innerHTML = '<button id="inner-only">Inner</button>';
    const innerOnly = inner.querySelector<HTMLElement>("#inner-only")!;
    const outerLast = outer.querySelector<HTMLElement>("#outer-last")!;
    const outerLastFocus = vi.fn();
    outerLast.addEventListener("focus", outerLastFocus);

    renderHook(() => useFocusTrap(refOf(outer), true));
    renderHook(() => useFocusTrap(refOf(inner), true));

    // `inner-only` is also the outer trap's first element: without the guard the outer
    // trap would send Shift+Tab to `outer-last`, out of the inner dialog.
    innerOnly.focus();
    pressTab(innerOnly, { shiftKey: true });

    expect(outerLastFocus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(innerOnly);
  });
});
