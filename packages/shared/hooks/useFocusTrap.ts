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
  "details > summary:first-of-type",
  '[contenteditable="true"]',
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function isFocusable(element: HTMLElement): boolean {
  if (element.tabIndex < 0) return false;

  // Ancestors too: an inert, hidden or aria-hidden subtree is out of the tab order.
  if (element.closest("[inert], [hidden], [aria-hidden='true']")) return false;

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
 * Keeps keyboard focus inside an active dialog. Initial focus and focus restore are the
 * dialog's job.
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
      // Already handled by a nested trap (its container sits inside this one).
      if (event.key !== "Tab" || event.defaultPrevented) return;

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

    // Guards against infinite recursion with 2+ active traps (e.g. CommandPalette inside
    // the mobile drawer): `.focus()` fires `focusin` synchronously, so each trap's redirect
    // would re-trigger the other's until the stack overflows.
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
