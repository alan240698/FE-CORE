"use client";

import { useEffect } from "react";
import type { RefObject } from "react";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not(:disabled)",
  'input:not(:disabled):not([type="hidden"])',
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "iframe",
  "object",
  "embed",
  "audio[controls]",
  "video[controls]",
  '[contenteditable="true"]',
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function isFocusable(element: HTMLElement): boolean {
  if (element.tabIndex < 0) return false;

  if (element.closest("[inert], [hidden]")) return false;

  if (element.getAttribute("aria-hidden") === "true") {
    return false;
  }

  const style = window.getComputedStyle(element);

  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.visibility === "collapse"
  ) {
    return false;
  }

  return element.getClientRects().length > 0;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isFocusable,
  );
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

/**
 * Keeps keyboard focus inside an active dialog.
 *
 * Initial focus and focus restoration remain the responsibility of the dialog
 * component, allowing each dialog to choose an appropriate focus target.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    const focusContainer = () => {
      container.focus({ preventScroll: true });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;

      const focusable = getFocusableElements(container);

      if (focusable.length === 0) {
        event.preventDefault();
        focusContainer();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) return;

      const activeElement = document.activeElement;

      const focusIsInside = container.contains(activeElement);

      if (!focusIsInside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
        return;
      }

      if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // Guards against infinite recursion when 2+ traps are active at once (e.g. opening
    // CommandPalette from inside AppFrame's mobile drawer): `.focus()` dispatches
    // `focusin` synchronously, so without this, each trap's redirect re-triggers the
    // other's, forever, and the stack overflows (a real crash this fixed).
    let isRedirecting = false;

    const onFocusIn = (event: FocusEvent) => {
      if (isRedirecting) return;

      const target = event.target;

      if (!(target instanceof Node)) return;
      if (container.contains(target)) return;

      const focusable = getFocusableElements(container);

      isRedirecting = true;
      (focusable[0] ?? container).focus({
        preventScroll: true,
      });
      isRedirecting = false;
    };

    container.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      container.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [containerRef, active]);
}
